const pool = require('../config/db');
const logger = require('../services/logger.service');
const { jsPDF } = require('jspdf');
const autoTable = require('jspdf-autotable').default;

/**
 * Générer une fiche de livraison complète (PDF)
 * GET /api/livraisons/:id_reception/fiche
 */
exports.generateFicheLivraison = async (req, res) => {
    const { id_reception } = req.params;

    try {
        // 1. Récupérer toutes les informations nécessaires
        const receptionQuery = `
            SELECT 
                r.*,
                c.numcommande, c.reference as ref_commande, c.datcommande,
                l.nom_lot, l.ref_lot,
                b.beneficiaire as nom_beneficiaire,
                m.reference as ref_marche, m.type_achat, m.objet, m.date_marche,
                f.designation as nom_fournisseur
            FROM reception r
            JOIN commande c ON r.id_commande = c.numcommande
            JOIN marche_unified m ON c.id_marche = m.id
            LEFT JOIN lot l ON r.id_lot = l.id_lot
            LEFT JOIN beneficiaire b ON r.id_beneficiaire = b.codbeni
            LEFT JOIN fournisseur f ON m.fournisseur = f.designation
            WHERE r.id = $1
        `;

        const { rows: receptionRows } = await pool.query(receptionQuery, [id_reception]);
        if (receptionRows.length === 0) {
            return res.status(404).json({ error: 'Réception non trouvée' });
        }

        const reception = receptionRows[0];

        // 2. Récupérer les articles de la réception
        const articlesQuery = `
            SELECT 
                lr.*,
                a.designation as nom_article,
                a.unite as nom_unite,
                ac.quantite as qte_commandee
            FROM ligne_reception lr
            JOIN article a ON lr.codart = a.codart
            LEFT JOIN artcommande ac ON ac.numcommande = $1 AND ac.codart = lr.codart
            WHERE lr.id_reception = $2
            ORDER BY a.designation
        `;

        const { rows: articles } = await pool.query(articlesQuery, [reception.numcommande, id_reception]);

        // 3. Calculer les totaux
        const montantTotal = articles.reduce((sum, art) => {
            return sum + (parseFloat(art.quantite) * parseFloat(art.prix_unitaire || 0));
        }, 0);

        // 4. Générer le PDF avec jsPDF
        const doc = new jsPDF();
        let yPos = 20;

        // En-tête
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('FICHE DE LIVRAISON', 105, yPos, { align: 'center' });
        yPos += 15;

        // Date de génération
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, 105, yPos, { align: 'center' });
        yPos += 15;

        // Informations Achat
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('INFORMATIONS ACHAT', 14, yPos);
        yPos += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Type d'achat: ${reception.type_achat || 'N/A'}`, 14, yPos);
        yPos += 6;
        doc.text(`Référence: ${reception.ref_marche || 'N/A'}`, 14, yPos);
        yPos += 6;
        doc.text(`Objet: ${reception.objet || 'N/A'}`, 14, yPos);
        yPos += 6;
        doc.text(`Date achat: ${reception.date_marche ? new Date(reception.date_marche).toLocaleDateString('fr-FR') : 'N/A'}`, 14, yPos);
        yPos += 6;
        doc.text(`Fournisseur: ${reception.nom_fournisseur || 'N/A'}`, 14, yPos);
        yPos += 10;

        // Informations Commande
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('INFORMATIONS COMMANDE', 14, yPos);
        yPos += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`N° Commande: ${reception.ref_commande || reception.numcommande}`, 14, yPos);
        yPos += 6;
        doc.text(`Date commande: ${reception.datcommande ? new Date(reception.datcommande).toLocaleDateString('fr-FR') : 'N/A'}`, 14, yPos);
        yPos += 10;

        // Informations Lot et Bénéficiaire
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('INFORMATIONS LIVRAISON', 14, yPos);
        yPos += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Lot: ${reception.nom_lot || 'N/A'} (${reception.ref_lot || 'N/A'})`, 14, yPos);
        yPos += 6;
        doc.text(`Bénéficiaire: ${reception.nom_beneficiaire || 'N/A'}`, 14, yPos);
        yPos += 10;

        // Informations PV Réception
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('INFORMATIONS PV RÉCEPTION', 14, yPos);
        yPos += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`N° PV: ${reception.reference_pv || 'N/A'}`, 14, yPos);
        yPos += 6;
        doc.text(`Date réception: ${reception.date_reception ? new Date(reception.date_reception).toLocaleDateString('fr-FR') : 'N/A'}`, 14, yPos);
        yPos += 6;
        doc.text(`Référence BL: ${reception.reference_bl || 'N/A'}`, 14, yPos);
        if (reception.date_bl) {
            yPos += 6;
            doc.text(`Date BL: ${new Date(reception.date_bl).toLocaleDateString('fr-FR')}`, 14, yPos);
        }
        yPos += 10;

        // Tableau des articles
        const tableData = articles.map(art => {
            const qteCommandee = parseFloat(art.qte_commandee || 0);
            const qteRecue = parseFloat(art.quantite || 0);
            const prixUnit = parseFloat(art.prix_unitaire || 0);
            const total = qteRecue * prixUnit;
            
            return [
                art.nom_article || art.codart,
                qteCommandee.toString(),
                qteRecue.toString(),
                prixUnit.toFixed(2),
                total.toFixed(2)
            ];
        });

        autoTable(doc, {
            startY: yPos,
            head: [['Article', 'Qté Cmd', 'Qté Reçue', 'Prix Unit.', 'Total']],
            body: tableData,
            styles: { fontSize: 9 },
            headStyles: { fillColor: [79, 129, 189], textColor: 255, fontStyle: 'bold' },
            columnStyles: {
                1: { halign: 'right' },
                2: { halign: 'right' },
                3: { halign: 'right' },
                4: { halign: 'right' }
            }
        });

        // Récupérer la position Y après le tableau
        const finalY = doc.lastAutoTable.finalY || yPos + (articles.length * 10) + 20;

        // Total
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('MONTANT TOTAL:', 14, finalY + 10);
        doc.text(montantTotal.toFixed(2) + ' DT', 180, finalY + 10, { align: 'right' });

        // Observations
        if (reception.observation) {
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('OBSERVATIONS', 14, finalY + 25);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(reception.observation, 14, finalY + 35, { maxWidth: 180 });
        }

        // Signatures (en bas de page)
        const pageHeight = doc.internal.pageSize.height;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('Bénéficiaire', 14, pageHeight - 50);
        doc.text('Fournisseur', 120, pageHeight - 50);
        
        doc.setLineWidth(0.5);
        doc.line(14, pageHeight - 40, 80, pageHeight - 40);
        doc.line(120, pageHeight - 40, 180, pageHeight - 40);

        // Sauvegarder la fiche dans la base
        const numFiche = `FL-${reception.numcommande}-${id_reception}`;
        pool.query(`
            INSERT INTO fiche_livraison (id_reception, id_commande, id_lot, id_beneficiaire, num_fiche, montant_total, observation)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (num_fiche) DO UPDATE SET 
                montant_total = EXCLUDED.montant_total,
                observation = EXCLUDED.observation
        `, [
            id_reception,
            reception.numcommande,
            reception.id_lot,
            reception.id_beneficiaire,
            numFiche,
            montantTotal,
            reception.observation
        ]).catch(err => logger.error('Erreur sauvegarde fiche', err));

        // Envoyer le PDF
        const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="fiche_livraison_${reception.numcommande}_${id_reception}.pdf"`);
        res.send(pdfBuffer);

    } catch (error) {
        logger.error('Erreur génération fiche livraison', error);
        res.status(500).json({ error: 'Erreur serveur: ' + error.message });
    }
};

/**
 * Récupérer une fiche de livraison
 */
exports.getFicheLivraison = async (req, res) => {
    const { id } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT f.*, 
                   r.reference_pv, r.date_reception,
                   c.reference as ref_commande,
                   l.nom_lot,
                   b.beneficiaire as nom_beneficiaire
            FROM fiche_livraison f
            LEFT JOIN reception r ON f.id_reception = r.id
            LEFT JOIN commande c ON f.id_commande = c.numcommande
            LEFT JOIN lot l ON f.id_lot = l.id_lot
            LEFT JOIN beneficiaire b ON f.id_beneficiaire = b.codbeni
            WHERE f.id_fiche = $1 OR f.id_reception = $1
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Fiche de livraison non trouvée' });
        }

        res.json(rows[0]);
    } catch (error) {
        logger.error('Erreur récupération fiche livraison', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};
