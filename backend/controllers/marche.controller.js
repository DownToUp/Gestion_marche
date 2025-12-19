// Contrôleur pour la gestion des marchés
const pool = require('../config/db');

// Fonctions de base pour permettre au serveur de démarrer
exports.getAllMarches = async (req, res) => {
    try {
        const {
            search = '',
            codfour = '',
            etat = '',
            type_achat = '',
            page = 1,
            limit = 20
        } = req.query;

        // Construction de la requête avec filtres
        let whereConditions = [];
        let values = [];
        let paramCount = 1;

        // Filtre de recherche (sur référence, objet, fournisseur)
        if (search.trim()) {
            whereConditions.push(`(
                LOWER(mu.reference) LIKE LOWER($${paramCount}) OR
                LOWER(mu.objet) LIKE LOWER($${paramCount}) OR
                LOWER(mu.fournisseur) LIKE LOWER($${paramCount})
            )`);
            values.push(`%${search.trim()}%`);
            paramCount++;
        }

        // Filtre par fournisseur
        if (codfour.trim()) {
            whereConditions.push(`mu.fournisseur ILIKE $${paramCount}`);
            values.push(`%${codfour.trim()}%`);
            paramCount++;
        }

        // Filtre par état
        if (etat.trim()) {
            whereConditions.push(`mu.etat_de_marche = $${paramCount}`);
            values.push(etat.trim());
            paramCount++;
        }

        // Filtre par type d'achat
        if (type_achat.trim()) {
            whereConditions.push(`mu.type_achat = $${paramCount}`);
            values.push(type_achat.trim());
            paramCount++;
        }

        // Construction de la clause WHERE
        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Calcul de l'offset pour la pagination
        const offset = (parseInt(page) - 1) * parseInt(limit);

        // Requête principale avec jointures pour récupérer les noms
        const query = `
            SELECT
                mu.id,
                mu.reference,
                mu.type_achat,
                mu.objet,
                mu.date_marche,
                mu.montant,
                mu.fournisseur,
                mu.etat_de_marche as etat,
                f.designation as fournisseur_nom,
                fam.famille as famille_nom
            FROM marche_unified mu
            LEFT JOIN fournisseur f ON f.codfour::text = mu.fournisseur
            LEFT JOIN famille fam ON fam.codfam::text = mu.code_famille
            ${whereClause}
            ORDER BY mu.date_marche DESC
            LIMIT $${paramCount} OFFSET $${paramCount + 1}
        `;

        values.push(parseInt(limit), offset);

        // Requête pour compter le total
        const countQuery = `
            SELECT COUNT(*) as total
            FROM marche_unified mu
            LEFT JOIN fournisseur f ON f.codfour::text = mu.fournisseur
            LEFT JOIN famille fam ON fam.codfam::text = mu.code_famille
            ${whereClause}
        `;

        const [result, countResult] = await Promise.all([
            pool.query(query, values),
            pool.query(countQuery, values.slice(0, -2)) // Retirer limit et offset pour le count
        ]);

        const total = parseInt(countResult.rows[0].total);
        const totalPages = Math.ceil(total / parseInt(limit));

        res.json({
            marches: result.rows,
            page: parseInt(page),
            totalPages,
            total,
            limit: parseInt(limit)
        });

    } catch (error) {
        console.error('Erreur getAllMarches:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getMarcheById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM marche_unified WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Marché non trouvé' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Erreur getMarcheById:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getMarcheArticles = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM article_marche_bcm WHERE id_marche = $1', [id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Erreur getMarcheArticles:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getAvailableArticlesForMarche = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM article WHERE codart NOT IN (SELECT codart FROM article_marche_bcm WHERE id_marche = $1)', [id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Erreur getAvailableArticlesForMarche:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getMarcheFullDetail = async (req, res) => {
    try {
        const { id } = req.params;

        // Récupérer les informations du marché
        const marcheResult = await pool.query('SELECT * FROM marche_unified WHERE id = $1', [id]);
        if (marcheResult.rows.length === 0) {
            return res.status(404).json({ error: 'Marché non trouvé' });
        }

        // Récupérer les lots du marché avec leurs articles et allocations
        const lotsQuery = `
            SELECT
                l.id_lot,
                l.numero_lot,
                l.designation,
                l.localisation,
                l.montant_lot,
                l.observation,
                l.created_at,
                l.updated_at,
                -- Informations sur les articles dans ce lot
                json_agg(
                    json_build_object(
                        'id_lot_article', la.id_lot_article,
                        'codart', amb.codart,
                        'designation', a.designation,
                        'prix_unitaire', amb.prix,
                        'unite', amb.unite,
                        'qte_globale', la.qte_globale,
                        'repartition', COALESCE(
                            (
                                SELECT json_agg(
                                    json_build_object(
                                        'id_beneficiaire', lab.id_beneficiaire,
                                        'qte_affectee', lab.qte_affectee,
                                        'beneficiaire_nom', b.beneficiaire
                                    )
                                )
                                FROM lot_article_benef lab
                                JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire
                                WHERE lab.id_lot_article = la.id_lot_article
                            ),
                            '[]'::json
                        )
                    )
                ) as articles
            FROM lot l
            LEFT JOIN lot_article la ON la.id_lot = l.id_lot
            LEFT JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
            LEFT JOIN article a ON a.codart = amb.codart
            WHERE l.id_marche = $1
            GROUP BY l.id_lot, l.numero_lot, l.designation, l.localisation, l.montant_lot, l.observation, l.created_at, l.updated_at
            ORDER BY l.numero_lot
        `;

        const lotsResult = await pool.query(lotsQuery, [id]);

        // Structurer la réponse
        const response = {
            ...marcheResult.rows[0],
            lots: lotsResult.rows.map(lot => ({
                ...lot,
                articles: lot.articles || []
            }))
        };

        res.json(response);
    } catch (error) {
        console.error('Erreur getMarcheFullDetail:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getMarcheReportData = async (req, res) => {
    try {
        const { id } = req.params;
        // Données de base pour le rapport
        const result = await pool.query('SELECT * FROM marche_unified WHERE id = $1', [id]);
        res.json(result.rows[0] || {});
    } catch (error) {
        console.error('Erreur getMarcheReportData:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getMarcheBcmArticles = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM article_marche_bcm WHERE id_marche = $1', [id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Erreur getMarcheBcmArticles:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getBeneficiairesByLot = async (req, res) => {
    try {
        const { id, id_lot } = req.params;
        const result = await pool.query(`
            SELECT DISTINCT b.* FROM beneficiaire b
            JOIN lot_article_benef lab ON lab.id_beneficiaire = b.codbeni
            JOIN lot_article la ON la.id_lot_article = lab.id_lot_article
            WHERE la.id_lot = $1
        `, [id_lot]);
        res.json(result.rows);
    } catch (error) {
        console.error('Erreur getBeneficiairesByLot:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getArticlesByLotAndBeneficiaire = async (req, res) => {
    try {
        const { id, id_lot, codbeni } = req.params;
        const result = await pool.query(`
            SELECT a.*, amb.prix, amb.unite, lab.qte_affectee
            FROM article a
            JOIN article_marche_bcm amb ON amb.codart = a.codart
            JOIN lot_article la ON la.id_m_bc = amb.id_m_bc
            JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
            WHERE la.id_lot = $1 AND lab.id_beneficiaire = $2 AND amb.id_marche = $3
        `, [id_lot, codbeni, id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Erreur getArticlesByLotAndBeneficiaire:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.createMarche = async (req, res) => {
    try {
        const { reference, type_achat, objet, montant, fournisseur } = req.body;

        // Validation des champs obligatoires
        if (!reference || !type_achat || !objet) {
            return res.status(400).json({
                error: 'Champs obligatoires manquants: reference, type_achat, objet'
            });
        }

        // Validation du type_achat
        const validTypes = ['MARCHE', 'BCM', 'AVENANT'];
        if (!validTypes.includes(type_achat)) {
            return res.status(400).json({
                error: 'Type d\'achat invalide. Valeurs autorisées: MARCHE, BCM, AVENANT'
            });
        }

        // Insertion avec id = reference
        const result = await pool.query(
            'INSERT INTO marche_unified (id, reference, type_achat, objet, date_marche, montant, fournisseur, etat_de_marche) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6, $7) RETURNING *',
            [reference, reference, type_achat, objet, montant, fournisseur, 'en_cours']
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Erreur createMarche:', error);

        // Gestion des conflits de référence unique
        if (error.code === '23505') { // Violation de contrainte unique
            return res.status(409).json({
                error: 'Un marché avec cette référence existe déjà'
            });
        }

        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.addArticleToMarche = async (req, res) => {
    try {
        const { id } = req.params;
        const { codart, qte_demandee, prix_unitaire } = req.body;

        if (!codart || !qte_demandee || !prix_unitaire) {
            return res.status(400).json({ error: 'Champs obligatoires manquants' });
        }

        // Vérifier que l'article existe
        const articleCheck = await pool.query('SELECT * FROM article WHERE codart = $1', [codart]);
        if (articleCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Article non trouvé' });
        }

        // Vérifier que le marché existe
        const marcheCheck = await pool.query('SELECT * FROM marche_unified WHERE id = $1', [id]);
        if (marcheCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Marché non trouvé' });
        }

        // Ajouter l'article au marché
        const result = await pool.query(`
            INSERT INTO article_marche_bcm (id_marche, codart, prix, unite, quant_demand)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [id, codart, prix_unitaire, articleCheck.rows[0].unite, qte_demandee]);

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Erreur addArticleToMarche:', error);
        if (error.code === '23505') { // Violation de contrainte unique
            res.status(400).json({ error: 'Cet article est déjà ajouté à ce marché' });
        } else {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
};

exports.updateMarcheArticle = async (req, res) => {
    try {
        const { id, articleId } = req.params;
        const { qte_demandee, prix_unitaire } = req.body;

        if (!qte_demandee && !prix_unitaire) {
            return res.status(400).json({ error: 'Au moins un champ à modifier requis' });
        }

        let updateFields = [];
        let values = [];
        let paramCount = 1;

        if (qte_demandee !== undefined) {
            updateFields.push(`quant_demand = $${paramCount++}`);
            values.push(qte_demandee);
        }

        if (prix_unitaire !== undefined) {
            updateFields.push(`prix = $${paramCount++}`);
            values.push(prix_unitaire);
        }

        values.push(id, articleId); // id_marche et id_m_bc

        const result = await pool.query(`
            UPDATE article_marche_bcm
            SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE id_marche = $${paramCount++} AND id_m_bc = $${paramCount}
            RETURNING *
        `, values);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Article non trouvé dans ce marché' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Erreur updateMarcheArticle:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.deleteArticleFromMarche = async (req, res) => {
    try {
        const { id, articleId } = req.params;

        // Vérifier que l'article n'est pas utilisé dans des lots/commandes
        const usageCheck = await pool.query(`
            SELECT COUNT(*) as count FROM lot_article la
            JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
            WHERE amb.id_marche = $1 AND amb.id_m_bc = $2
        `, [id, articleId]);

        if (parseInt(usageCheck.rows[0].count) > 0) {
            return res.status(400).json({
                error: 'Impossible de supprimer cet article car il est utilisé dans des lots'
            });
        }

        const result = await pool.query(
            'DELETE FROM article_marche_bcm WHERE id_marche = $1 AND id_m_bc = $2 RETURNING *',
            [id, articleId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Article non trouvé dans ce marché' });
        }

        res.json({ message: 'Article supprimé du marché', article: result.rows[0] });
    } catch (error) {
        console.error('Erreur deleteArticleFromMarche:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.addArticleToLot = async (req, res) => {
    try {
        const { id, idLot } = req.params;
        const { codart, prix_unitaire, qte_globale, repartition } = req.body;

        if (!codart || !prix_unitaire || !qte_globale) {
            return res.status(400).json({ error: 'Champs obligatoires manquants: codart, prix_unitaire, qte_globale' });
        }

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Vérifier que l'article existe dans le marché
            const articleMarche = await client.query(
                'SELECT id_m_bc FROM article_marche_bcm WHERE id_marche = $1 AND codart = $2',
                [id, codart]
            );

            if (articleMarche.rows.length === 0) {
                throw new Error('Article non trouvé dans ce marché');
            }

            const idMbc = articleMarche.rows[0].id_m_bc;

            // Ajouter l'article au lot
            const lotArticleResult = await client.query(`
                INSERT INTO lot_article (id_lot, id_m_bc, qte_globale)
                VALUES ($1, $2, $3)
                RETURNING id_lot_article
            `, [idLot, idMbc, qte_globale]);

            const idLotArticle = lotArticleResult.rows[0].id_lot_article;

            // Allouer aux bénéficiaires seulement si repartition est fourni
            if (repartition && repartition.length > 0) {
                for (const rep of repartition) {
                    if (!rep.codbeni || !rep.qte) {
                        throw new Error('Données de répartition incomplètes');
                    }

                    await client.query(`
                        INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
                        VALUES ($1, $2, $3)
                    `, [idLotArticle, rep.codbeni, rep.qte]);
                }
            }

            await client.query('COMMIT');

            res.status(201).json({
                message: 'Article ajouté au lot avec allocation aux bénéficiaires',
                id_lot_article: idLotArticle
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Erreur addArticleToLot:', error);
        res.status(500).json({ error: error.message || 'Erreur serveur' });
    }
};

exports.allocateArticleToBeneficiaries = async (req, res) => {
    try {
        const { id, idLot, articleId } = req.params;
        const { repartition } = req.body;

        if (!repartition || repartition.length === 0) {
            return res.status(400).json({ error: 'Répartition requise' });
        }

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Trouver l'id_lot_article
            const lotArticle = await client.query(`
                SELECT la.id_lot_article FROM lot_article la
                JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
                WHERE la.id_lot = $1 AND amb.id_marche = $2 AND amb.id_m_bc = $3
            `, [idLot, id, articleId]);

            if (lotArticle.rows.length === 0) {
                throw new Error('Article non trouvé dans ce lot');
            }

            const idLotArticle = lotArticle.rows[0].id_lot_article;

            // Supprimer les allocations existantes
            await client.query(
                'DELETE FROM lot_article_benef WHERE id_lot_article = $1',
                [idLotArticle]
            );

            // Ajouter les nouvelles allocations
            for (const rep of repartition) {
                if (!rep.codbeni || !rep.qte) {
                    throw new Error('Données de répartition incomplètes');
                }

                await client.query(`
                    INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
                    VALUES ($1, $2, $3)
                `, [idLotArticle, rep.codbeni, rep.qte]);
            }

            await client.query('COMMIT');

            res.json({ message: 'Allocation mise à jour avec succès' });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Erreur allocateArticleToBeneficiaries:', error);
        res.status(500).json({ error: error.message || 'Erreur serveur' });
    }
};

exports.updateMarche = async (req, res) => {
    try {
        const { id } = req.params;
        const { reference, objet, montant, fournisseur, etat_de_marche } = req.body;

        if (!reference && !objet && !montant && !fournisseur && !etat_de_marche) {
            return res.status(400).json({ error: 'Au moins un champ à modifier requis' });
        }

        let updateFields = [];
        let values = [];
        let paramCount = 1;

        if (reference !== undefined) {
            updateFields.push(`reference = $${paramCount++}`);
            values.push(reference);
        }

        if (objet !== undefined) {
            updateFields.push(`objet = $${paramCount++}`);
            values.push(objet);
        }

        if (montant !== undefined) {
            updateFields.push(`montant = $${paramCount++}`);
            values.push(montant);
        }

        if (fournisseur !== undefined) {
            updateFields.push(`fournisseur = $${paramCount++}`);
            values.push(fournisseur);
        }

        if (etat_de_marche !== undefined) {
            updateFields.push(`etat_de_marche = $${paramCount++}`);
            values.push(etat_de_marche);
        }

        values.push(id);

        const result = await pool.query(`
            UPDATE marche_unified
            SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE id = $${paramCount}
            RETURNING *
        `, values);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Marché non trouvé' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Erreur updateMarche:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.deleteMarche = async (req, res) => {
    try {
        const { id } = req.params;

        // Vérifier que le marché n'a pas de commandes actives
        const commandesCheck = await pool.query(`
            SELECT COUNT(*) as count FROM commande
            WHERE id_marche = $1
        `, [id]);

        if (parseInt(commandesCheck.rows[0].count) > 0) {
            return res.status(400).json({
                error: 'Impossible de supprimer ce marché car il a des commandes associées'
            });
        }

        // Supprimer le marché (les cascades supprimeront automatiquement les lots et allocations)
        const result = await pool.query(
            'DELETE FROM marche_unified WHERE id = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Marché non trouvé' });
        }

        res.json({
            message: 'Marché supprimé avec succès',
            marche: result.rows[0]
        });
    } catch (error) {
        console.error('Erreur deleteMarche:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get détails hiérarchiques d'un marché (lots -> articles -> bénéficiaires)
 * Avec calculs financiers complets
 */
exports.getMarcheDetailsHierarchiques = async (req, res) => {
    const { id } = req.params;

    try {
        const query = `
            SELECT
                -- Informations du marché
                mu.id as marche_id,
                mu.reference as marche_reference,
                mu.type_achat,
                mu.objet as marche_objet,
                mu.montant as marche_montant_total,
                mu.fournisseur,
                mu.etat_de_marche,

                -- Informations du lot
                l.id_lot,
                l.numero_lot,
                l.designation as lot_designation,
                l.localisation as lot_localisation,
                l.montant_lot,

                -- Informations de l'article
                amb.codart,
                a.designation as article_designation,
                amb.prix as prix_unitaire,
                amb.unite,
                la.qte_globale as quantite_totale_lot,

                -- Informations du bénéficiaire
                b.codbeni,
                b.beneficiaire as nom_beneficiaire,
                lab.qte_affectee as quantite_beneficiaire,

                -- Calculs financiers
                (amb.prix * lab.qte_affectee) as montant_beneficiaire,
                (amb.prix * la.qte_globale) as montant_total_article_lot,

                -- Informations de commande (si existe)
                c.numcommande,
                c.reference as commande_reference,
                c.datcommande,

                -- Informations de réception (si existe)
                r.id as reception_id,
                r.date_reception,
                r.reference_bl

            FROM marche_unified mu

            -- Jointure avec les lots
            LEFT JOIN lot l ON l.id_marche = mu.id

            -- Jointure avec les articles du marché
            LEFT JOIN article_marche_bcm amb ON amb.id_marche = mu.id

            -- Jointure avec les articles dans les lots
            LEFT JOIN lot_article la ON la.id_m_bc = amb.id_m_bc AND la.id_lot = l.id_lot

            -- Jointure avec l'allocation aux bénéficiaires
            LEFT JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article

            -- Jointure avec les bénéficiaires
            LEFT JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire

            -- Jointure avec les articles (pour le nom)
            LEFT JOIN article a ON a.codart = amb.codart

            -- Jointure avec les commandes (optionnel)
            LEFT JOIN commande c ON c.id_marche = mu.id AND c.id_lot = l.id_lot AND c.id_beneficiaire = b.codbeni

            -- Jointure avec les réceptions (optionnel)
            LEFT JOIN reception r ON r.id_commande = c.numcommande

            WHERE mu.id = $1

            ORDER BY
                l.numero_lot,
                amb.codart,
                b.beneficiaire
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Marché non trouvé' });
        }

        // Structurer les données de manière hiérarchique
        const marcheDetails = {
            marche: {
                id: result.rows[0].marche_id,
                reference: result.rows[0].marche_reference,
                type_achat: result.rows[0].type_achat,
                objet: result.rows[0].marche_objet,
                montant_total: result.rows[0].marche_montant_total,
                fournisseur: result.rows[0].fournisseur,
                etat: result.rows[0].etat_de_marche
            },
            lots: []
        };

        // Grouper par lot
        const lotsMap = new Map();

        result.rows.forEach(row => {
            if (!row.id_lot) return; // Pas de lot défini

            if (!lotsMap.has(row.id_lot)) {
                lotsMap.set(row.id_lot, {
                    id_lot: row.id_lot,
                    numero_lot: row.numero_lot,
                    designation: row.lot_designation,
                    localisation: row.lot_localisation,
                    montant_lot: row.montant_lot,
                    articles: new Map()
                });
            }

            const lot = lotsMap.get(row.id_lot);

            // Grouper par article dans le lot
            if (row.codart && !lot.articles.has(row.codart)) {
                lot.articles.set(row.codart, {
                    codart: row.codart,
                    designation: row.article_designation,
                    prix_unitaire: row.prix_unitaire,
                    unite: row.unite,
                    quantite_totale_lot: row.quantite_totale_lot,
                    montant_total_article_lot: row.montant_total_article_lot,
                    beneficiaires: []
                });
            }

            // Ajouter le bénéficiaire si défini
            if (row.codart && row.codbeni) {
                const article = lot.articles.get(row.codart);
                article.beneficiaires.push({
                    codbeni: row.codbeni,
                    nom_beneficiaire: row.nom_beneficiaire,
                    quantite_affectee: row.quantite_beneficiaire,
                    montant_beneficiaire: row.montant_beneficiaire,
                    commande: row.numcommande ? {
                        numcommande: row.numcommande,
                        reference: row.commande_reference,
                        date: row.datcommande
                    } : null,
                    reception: row.reception_id ? {
                        id: row.reception_id,
                        date_reception: row.date_reception,
                        reference_bl: row.reference_bl
                    } : null
                });
            }
        });

        // Convertir la Map en array pour la réponse
        marcheDetails.lots = Array.from(lotsMap.values()).map(lot => ({
            ...lot,
            articles: Array.from(lot.articles.values())
        }));

        // Calculs de résumé
        let totalCommande = { quantite: 0, montant: 0 };
        let totalRecu = { quantite: 0, montant: 0 };

        marcheDetails.lots.forEach(lot => {
            lot.articles.forEach(article => {
                article.beneficiaires.forEach(benef => {
                    if (benef.commande) {
                        totalCommande.quantite += benef.quantite_affectee;
                        totalCommande.montant += benef.montant_beneficiaire;
                    }
                    if (benef.reception) {
                        totalRecu.quantite += benef.quantite_affectee;
                        totalRecu.montant += benef.montant_beneficiaire;
                    }
                });
            });
        });

        marcheDetails.resume = {
            total_commande: totalCommande,
            total_recu: totalRecu,
            en_attente: {
                quantite: totalCommande.quantite - totalRecu.quantite,
                montant: totalCommande.montant - totalRecu.montant
            }
        };

        res.json(marcheDetails);

    } catch (error) {
        console.error('Erreur récupération détails hiérarchiques:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};
