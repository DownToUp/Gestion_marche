import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Table, Button, Modal, Form, Alert, Spinner, Tabs, Tab, Badge } from 'react-bootstrap';
import * as marcheService from '../../services/marche.service';
import * as commandeService from '../../services/commande.service';
import * as receptionService from '../../services/reception.service';
import * as lotService from '../../services/lot.service';
import * as articleService from '../../services/article.service';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './MarcheDetailPage.css';

const MarcheDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Debug: log the route param
    console.log('🚀 MarcheDetailPage – route param id:', id);

    const isValidId = id && id !== 'undefined';

    const [data, setData] = useState(null);
    const [report, setReport] = useState([]);
    const [marketArticles, setMarketArticles] = useState([]); // Articles from marche_details
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('lots');

    const [showAddModal, setShowAddModal] = useState(false);
    const [availableArticles, setAvailableArticles] = useState([]);
    const [newArticleData, setNewArticleData] = useState({
        codart: '',
        qte_demandee: '',
        prix_unitaire: ''
    });
    const [submittingArticle, setSubmittingArticle] = useState(false);

    // Commandes State
    const [commandes, setCommandes] = useState([]);
    const [showCmdModal, setShowCmdModal] = useState(false);
    const [availableLots, setAvailableLots] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [filteredArticles, setFilteredArticles] = useState([]);
    const [newCmdData, setNewCmdData] = useState({
        reference: '',
        date_commande: new Date().toISOString().split('T')[0],
        observation: '',
        id_lot: '',
        codbeni: '',
        selectedArticles: {} // { codart: quantity }
    });
    const [submittingCmd, setSubmittingCmd] = useState(false);

    // Receptions State
    const [receptions, setReceptions] = useState([]);
    const [showRecModal, setShowRecModal] = useState(false);
    const [recFormData, setRecFormData] = useState({
        id_commande: '',
        reference_bl: '',
        date_bl: '',
        reference_pv: '',
        date_reception: new Date().toISOString().split('T')[0],
        observation: '',
        articles: {} // { codart: quantity }
    });
    const [selectedCommandDetails, setSelectedCommandDetails] = useState(null);
    const [submittingRec, setSubmittingRec] = useState(false);

    // Lot creation state
    const [showCreateLotModal, setShowCreateLotModal] = useState(false);
    const [newLotData, setNewLotData] = useState({
        nom_lot: '',
        prefixe: ''
    });
    const [submittingLot, setSubmittingLot] = useState(false);

    // Add article to lot state
    const [showAddArticleToLotModal, setShowAddArticleToLotModal] = useState(false);
    const [selectedLotForArticle, setSelectedLotForArticle] = useState('');
    const [availableArticlesForLot, setAvailableArticlesForLot] = useState([]);
    const [availableBeneficiaries, setAvailableBeneficiaries] = useState([]);
    const [newArticleToLotData, setNewArticleToLotData] = useState({
        codart: '',
        prix_unitaire: '',
        qte_globale: '',
        repartition: [] // { codbeni: '', qte: '' }
    });
    const [submittingArticleToLot, setSubmittingArticleToLot] = useState(false);

    // Lot beneficiaries state
    const [lotBeneficiaries, setLotBeneficiaries] = useState({}); // { lotId: [beneficiaries] }
    const [showLotBeneficiariesModal, setShowLotBeneficiariesModal] = useState(false);
    const [selectedLotForBeneficiaries, setSelectedLotForBeneficiaries] = useState('');
    const [newLotBeneficiariesData, setNewLotBeneficiariesData] = useState([]); // [{ id_beneficiaire, quantite_totale, montant_total }]
    const [submittingLotBeneficiaries, setSubmittingLotBeneficiaries] = useState(false);

    useEffect(() => {
        if (!isValidId) {
            setError('Identifiant de marché invalide');
            setLoading(false);
            return;
        }
        const fetchDetail = async () => {
            try {
                setLoading(true);
                setError('');
                const [detailRes, reportRes, artRes, cmdRes, recRes] = await Promise.all([
                    marcheService.getMarcheFullDetail(id),
                    marcheService.getMarcheReportData(id),
                    marcheService.getMarcheArticles(id),
                    commandeService.getCommandesByMarche(id),
                    receptionService.getReceptionsByMarche(id)
                ]);
                setData(detailRes.data);
                setReport(reportRes.data.report || []);
                setMarketArticles(artRes.data.articles || []);
                setCommandes(cmdRes.data || []);
                setReceptions(recRes.data || []);

                // Load beneficiaries for all lots
                const lots = detailRes.data?.lots || [];
                for (const lot of lots) {
                    await loadLotBeneficiaries(lot.id_lot);
                }
            } catch (err) {
                console.error('Erreur détail marché:', err);
                console.error('Response:', err.response);
                const errorMessage = err.response?.data?.error || err.message || 'Erreur lors du chargement des détails du marché.';
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
    }, [id]);

    if (loading) return (
        <Container className="text-center mt-5">
            <Spinner animation="border" />
            <p>Chargement des détails du marché...</p>
        </Container>
    );

    if (!isValidId) return (
        <Container className="mt-4">
            <Alert variant="danger">Identifiant de marché manquant ou invalide. Veuillez naviguer depuis la liste des marchés.</Alert>
        </Container>
    );

    // Initialize with default values if data loading fails
    const marche = data?.marche || { reference: `Marché ${id}`, objet: 'Chargement en cours...', date_doc: '', date_expiration: '' };
    const lots = data?.lots || [];
    const total_marche = data?.total_marche || 0;

    // Compute fallback totals client-side when backend does not provide them
    const computedLots = (lots || []).map(lot => {
        const articles = lot.articles || [];
        const computedArticles = articles.map(a => {
            const qte = parseFloat(a.qte_globale || a.qte || 0) || 0;
            const pu = parseFloat(a.prix_unitaire || a.pu || 0) || 0;
            const montant = parseFloat(a.montant_article_lot || a.montant || (qte * pu)) || 0;
            return { ...a, qte_globale: qte, prix_unitaire: pu, montant_article_lot: montant };
        });
        const total_lot_calc = computedArticles.reduce((s, a) => s + (a.montant_article_lot || 0), 0);
        return { ...lot, articles: computedArticles, total_lot: parseFloat(lot.total_lot || total_lot_calc) };
    });

    // Calculate totalMarketArticles before using it
    const totalMarketArticles = marketArticles.reduce((sum, art) => sum + (parseFloat(art.qte_demandee) * parseFloat(art.prix_unitaire)), 0);

    const computedTotalMarche = total_marche || computedLots.reduce((s, l) => s + (parseFloat(l.total_lot) || 0), 0) || totalMarketArticles || 0;

    const formatCurrency = (amount) => (amount || 0).toLocaleString('fr-TN', { style: 'currency', currency: 'TND' });

    // Aggregate beneficiary totals across all lots using a more functional approach
    const calculateBeneficiaryTotals = (lots) => {
        return lots.reduce((acc, lot) => {
            lot.articles.forEach(article => {
                article.repartition.forEach(r => {
                    if (!acc[r.beneficiaire]) {
                        acc[r.beneficiaire] = { qte: 0, montant: 0 };
                    }
                    acc[r.beneficiaire].montant += r.montant;
                });
            });
            return acc;
        }, {}); // Provide initial empty object to prevent reduce error on empty array
    };
    const beneficiaryEntries = Object.entries(calculateBeneficiaryTotals(lots));

    const handleShowAddModal = async () => {
        try {
            setLoading(true); // Small loading indicator if needed or just use consistent loading state
            const res = await marcheService.getAvailableArticlesForMarche(id);
            setAvailableArticles(res.data);
            setShowAddModal(true);
        } catch (err) {
            alert('Erreur lors du chargement des articles disponibles');
        } finally {
            setLoading(false);
        }
    };

    const handleAddArticle = async (e) => {
        e.preventDefault();
        if (!newArticleData.codart || !newArticleData.qte_demandee || !newArticleData.prix_unitaire) return;

        try {
            setSubmittingArticle(true);
            await marcheService.addArticleToMarche(id, newArticleData);

            // Refresh articles list
            const artRes = await marcheService.getMarcheArticles(id);
            setMarketArticles(artRes.data.articles || []);

            setShowAddModal(false);
            setNewArticleData({ codart: '', qte_demandee: '', prix_unitaire: '' });
        } catch (err) {
            alert('Erreur lors de l\'ajout de l\'article: ' + (err.response?.data?.error || err.message));
        } finally {
            setSubmittingArticle(false);
        }
    };

    const handleShowCmdModal = async () => {
        try {
            // Fetch lots for this marché
            const lotsRes = await lotService.getLotsByMarche(id);
            setAvailableLots(lotsRes.data || []);
            setShowCmdModal(true);

            // Generate auto reference
            const nextRef = `CMD-${id}-${Date.now()}`;
            setNewCmdData(prev => ({ ...prev, reference: nextRef }));
        } catch (err) {
            alert('Erreur lors du chargement des lots');
        }
    };

    const handleLotChange = async (lotId) => {
        setNewCmdData(prev => ({ ...prev, id_lot: lotId, codbeni: '', selectedArticles: {} }));
        setBeneficiaires([]);
        setFilteredArticles([]);

        if (!lotId) return;

        try {
            // Fetch beneficiaires for selected lot
            const benRes = await marcheService.getBeneficiairesByLot(id, lotId);
            setBeneficiaires(benRes.data || []);
        } catch (err) {
            alert('Erreur lors du chargement des bénéficiaires');
        }
    };

    const handleBeneficiaireChange = async (codbeni) => {
        setNewCmdData(prev => ({ ...prev, codbeni, selectedArticles: {} }));
        setFilteredArticles([]);

        if (!codbeni || !newCmdData.id_lot) return;

        try {
            // Fetch articles for selected lot + beneficiaire
            const artRes = await marcheService.getArticlesByLotAndBeneficiaire(id, newCmdData.id_lot, codbeni);
            setFilteredArticles(artRes.data || []);
        } catch (err) {
            alert('Erreur lors du chargement des articles');
        }
    };

    const handleCreateCommande = async (e) => {
        e.preventDefault();

        if (!newCmdData.id_lot) {
            alert('Veuillez sélectionner un lot.');
            return;
        }

        if (!newCmdData.codbeni) {
            alert('Veuillez sélectionner un bénéficiaire.');
            return;
        }

        const articlesToOrder = Object.entries(newCmdData.selectedArticles)
            .filter(([_, qte]) => qte > 0)
            .map(([codart, qte]) => ({ codart, quantite: parseFloat(qte) }));

        if (articlesToOrder.length === 0) {
            alert('Veuillez sélectionner au moins un article avec une quantité.');
            return;
        }

        try {
            setSubmittingCmd(true);
            await commandeService.createCommande({
                id_marche: id,
                reference: newCmdData.reference,
                date_commande: newCmdData.date_commande,
                observation: newCmdData.observation,
                articles: articlesToOrder,
                id_lot: newCmdData.id_lot,
                codbeni: newCmdData.codbeni
            });

            // Refresh commandes
            const cmdRes = await commandeService.getCommandesByMarche(id);
            setCommandes(cmdRes.data || []);

            setShowCmdModal(false);
            setNewCmdData({
                reference: '',
                date_commande: new Date().toISOString().split('T')[0],
                observation: '',
                id_lot: '',
                codbeni: '',
                selectedArticles: {}
            });
            setAvailableLots([]);
            setBeneficiaires([]);
            setFilteredArticles([]);
            alert('Commande créée avec succès !');
        } catch (err) {
            alert('Erreur création commande: ' + (err.response?.data?.error || err.message));
        } finally {
            setSubmittingCmd(false);
        }
    };



    const handleCommandSelection = async (cmdId) => {
        setRecFormData(prev => ({ ...prev, id_commande: cmdId, articles: {} }));
        if (!cmdId) {
            setSelectedCommandDetails(null);
            return;
        }
        try {
            const res = await commandeService.getCommandeById(cmdId);
            setSelectedCommandDetails(res.data);
        } catch (err) {
            alert("Erreur lors du chargement de la commande");
        }
    };

    const handleCreateReception = async (e) => {
        e.preventDefault();
        const articlesToReceive = Object.entries(recFormData.articles)
            .filter(([_, qte]) => qte > 0)
            .map(([codart, qte]) => ({ codart, quantite: parseFloat(qte) }));

        if (articlesToReceive.length === 0) {
            alert("Veuillez saisir au moins une quantité reçue.");
            return;
        }

        try {
            setSubmittingRec(true);
            await receptionService.createReception({
                id_commande: recFormData.id_commande,
                reference_bl: recFormData.reference_bl,
                date_bl: recFormData.date_bl,
                reference_pv: recFormData.reference_pv,
                date_reception: recFormData.date_reception,
                observation: recFormData.observation,
                articles: articlesToReceive
            });

            // Refresh
            const recRes = await receptionService.getReceptionsByMarche(id);
            setReceptions(recRes.data || []);

            setShowRecModal(false);
            setRecFormData({
                id_commande: '',
                reference_bl: '',
                date_bl: '',
                reference_pv: '',
                date_reception: new Date().toISOString().split('T')[0],
                observation: '',
                articles: {}
            });
            setSelectedCommandDetails(null);
            alert("Réception créée avec succès !");
        } catch (err) {
            alert('Erreur création réception: ' + (err.response?.data?.error || err.message));
        } finally {
            setSubmittingRec(false);
        }
    };

    const handlePrintCommande = async (cmdId) => {
        try {
            const res = await commandeService.getCommandeById(cmdId);
            const { commande, articles } = res.data;

            const doc = new jsPDF();

            // --- HEADER ---
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.text("RÉPUBLIQUE TUNISIENNE", 105, 10, { align: 'center' });

            // Date (Top Right)
            doc.setFont('helvetica', 'normal');
            doc.text(`Le : ${new Date(commande.datcommande).toLocaleDateString('fr-TN')}`, 195, 20, { align: 'right' });

            // Title
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.setDrawColor(0);
            doc.rect(50, 25, 110, 10); // Box around title
            doc.text(`BON DE COMMANDE N° ${commande.reference}`, 105, 32, { align: 'center' });

            // --- INFO BLOCKS ---
            let yPos = 45;
            doc.setFontSize(11);

            // Left: Marche Info
            doc.setFont('helvetica', 'bold');
            doc.text("Référence Marché :", 14, yPos);
            doc.setFont('helvetica', 'normal');
            doc.text(marche?.reference || '-', 55, yPos);
            yPos += 7;

            doc.setFont('helvetica', 'bold');
            doc.text("Objet :", 14, yPos);
            doc.setFont('helvetica', 'normal');
            const splitObjet = doc.splitTextToSize(marche?.objet || '-', 100);
            doc.text(splitObjet, 30, yPos);

            // Right: Supplier Info
            doc.setFont('helvetica', 'bold');
            doc.text("Fournisseur :", 120, 45);
            doc.setFont('helvetica', 'normal');
            doc.text(marche?.fournisseur_nom || 'Non spécifié', 145, 45);
            if (marche?.fournisseur_adresse) {
                const splitAddr = doc.splitTextToSize(marche.fournisseur_adresse, 60);
                doc.text(splitAddr, 145, 52);
            }

            // Adjust Y for table based on split text
            yPos = Math.max(yPos + (splitObjet.length * 5) + 5, 65);

            if (commande.observation) {
                doc.setFont('helvetica', 'bold');
                doc.text("Note :", 14, yPos);
                doc.setFont('helvetica', 'italic');
                doc.text(commande.observation, 30, yPos);
                yPos += 10;
            }

            // Articles Table
            const tableBody = articles.map((art, index) => [
                index + 1,
                art.codart,
                art.designation || '',
                art.nom_unite || 'U',
                Number(art.quantite).toLocaleString('fr-TN'),
                Number(art.prix_unitaire).toLocaleString('fr-TN', { minimumFractionDigits: 3 }),
                (Number(art.quantite) * Number(art.prix_unitaire)).toLocaleString('fr-TN', { minimumFractionDigits: 3 })
            ]);

            doc.autoTable({
                startY: yPos,
                head: [['N°', 'Code', 'Désignation', 'Unité', 'Quantité', 'P.U (DT)', 'Total (DT)']],
                body: tableBody,
                theme: 'striped',
                headStyles: { fillColor: [41, 128, 185], textColor: 255, halign: 'center' },
                columnStyles: {
                    0: { halign: 'center', cellWidth: 10 },
                    4: { halign: 'right' },
                    5: { halign: 'right' },
                    6: { halign: 'right' }
                },
                styles: { fontSize: 10, cellPadding: 2 }
            });

            // Footer / Total
            const totalCmd = articles.reduce((sum, art) => sum + (Number(art.quantite) * Number(art.prix_unitaire || 0)), 0);
            const finalY = doc.lastAutoTable.finalY + 10;

            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            // Total Box
            doc.setFillColor(240, 240, 240);
            doc.rect(130, finalY - 5, 65, 12, 'F');
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text(`MONTANT TOTAL :`, 135, finalY + 3);
            doc.text(`${totalCmd.toLocaleString('fr-TN', { minimumFractionDigits: 3 })} DT`, 190, finalY + 3, { align: 'right' });

            // Signatures
            const sigY = finalY + 30;
            doc.setDrawColor(100);
            doc.line(14, sigY - 5, 196, sigY - 5); // Separator line

            doc.setFontSize(11);
            doc.text("SERVICE CONTRACTANT", 40, sigY, { align: 'center' });
            doc.text("LE COCONTRACTANT", 160, sigY, { align: 'center' });

            doc.setFontSize(9);
            doc.setFont('helvetica', 'italic');
            doc.text("(Cachet et Signature)", 40, sigY + 5, { align: 'center' });
            doc.text("(Cachet et Signature)", 160, sigY + 5, { align: 'center' });

            doc.save(`Bon_Commande_${commande.reference}.pdf`);

        } catch (err) {
            console.error(err);
            alert("Erreur lors de la génération du PDF");
        }
    };

    // Handle lot creation
    const handleShowCreateLotModal = () => {
        setShowCreateLotModal(true);
    };

    const handleCreateLot = async (e) => {
        e.preventDefault();
        if (!newLotData.nom_lot || !newLotData.prefixe) {
            alert('Veuillez remplir tous les champs obligatoires');
            return;
        }

        try {
            setSubmittingLot(true);
            const res = await lotService.createLot({
                id_doc: id,
                nom_lot: newLotData.nom_lot,
                prefixe: newLotData.prefixe
            });

            if (res.data.existing) {
                // Lot already exists, show message
                alert(res.data.message || 'Un lot avec ce nom existe déjà pour ce marché.');
                setShowCreateLotModal(false);
                setNewLotData({ nom_lot: '', prefixe: '' });
            } else {
                // New lot created successfully
                // Refresh the page data
                const [detailRes, reportRes, artRes, cmdRes, recRes] = await Promise.all([
                    marcheService.getMarcheFullDetail(id),
                    marcheService.getMarcheReportData(id),
                    marcheService.getMarcheArticles(id),
                    commandeService.getCommandesByMarche(id),
                    receptionService.getReceptionsByMarche(id)
                ]);
                setData(detailRes.data);
                setReport(reportRes.data.report || []);
                setMarketArticles(artRes.data.articles || []);
                setCommandes(cmdRes.data || []);
                setReceptions(recRes.data || []);

                setShowCreateLotModal(false);
                setNewLotData({ nom_lot: '', prefixe: '' });
                alert('Lot créé avec succès !');
            }
        } catch (err) {
            alert('Erreur lors de la création du lot: ' + (err.response?.data?.error || err.message));
        } finally {
            setSubmittingLot(false);
        }
    };

    // Handle adding article to lot
    const handleShowAddArticleToLotModal = async (lotId) => {
        setSelectedLotForArticle(lotId);
        try {
            console.log('🔍 Chargement des articles et bénéficiaires disponibles...');

            // Load articles and beneficiaries in parallel
            const [articlesRes, beneficiariesRes] = await Promise.all([
                articleService.getAllArticles({ limit: 1000 }),
                lotService.getAvailableBeneficiaries()
            ]);

            console.log('📦 Articles récupérés:', articlesRes.data);
            console.log('👥 Bénéficiaires récupérés:', beneficiariesRes.data);

            setAvailableArticlesForLot(articlesRes.data || []);
            setAvailableBeneficiaries(beneficiariesRes.data || []);
            setShowAddArticleToLotModal(true);
        } catch (err) {
            console.error('❌ Erreur chargement données:', err);
            alert('Erreur lors du chargement des données: ' + (err.response?.data?.error || err.message));
        }
    };

    const handleAddArticleToLot = async (e) => {
        e.preventDefault();

        console.log('🛠️ Données du formulaire:', newArticleToLotData);

        if (!newArticleToLotData.codart || !newArticleToLotData.prix_unitaire || !newArticleToLotData.qte_globale || newArticleToLotData.repartition.length === 0) {
            alert('Veuillez remplir tous les champs obligatoires');
            return;
        }

        // Validate repartition
        const totalRepartition = newArticleToLotData.repartition.reduce((sum, r) => sum + parseFloat(r.qte || 0), 0);
        if (totalRepartition !== parseFloat(newArticleToLotData.qte_globale)) {
            alert('La somme des quantités réparties doit être égale à la quantité globale');
            return;
        }

        // Validate that all repartition fields are filled
        const invalidRepartition = newArticleToLotData.repartition.find(r => !r.codbeni || !r.qte || r.qte === '');
        if (invalidRepartition) {
            alert('Tous les champs de répartition doivent être remplis');
            return;
        }

        try {
            setSubmittingArticleToLot(true);

            console.log('📤 Envoi des données au backend...');

            // First, add the article to article_marche_bcm with the specified price
            const selectedArticle = availableArticlesForLot.find(a => a.codart === newArticleToLotData.codart);
            console.log('📦 Article sélectionné:', selectedArticle);

            const articleData = {
                codart: newArticleToLotData.codart,
                prix_unitaire: parseFloat(newArticleToLotData.prix_unitaire),
                unite: selectedArticle?.code_unite || null
            };
            console.log('📤 Données article_marche_bcm:', articleData);

            await marcheService.addArticleToMarche(id, articleData);

            // Get the newly created article_marche_bcm entry
            const bcmArticlesRes = await marcheService.getMarcheBcmArticles(id);
            const bcmArticle = bcmArticlesRes.data.find(a => a.codart === newArticleToLotData.codart);

            if (!bcmArticle) {
                throw new Error('Erreur lors de la récupération de l\'article ajouté');
            }

            console.log('✅ Article BCM trouvé:', bcmArticle);

            // Get current articles for the lot
            const currentArticlesRes = await lotService.getLotArticles(selectedLotForArticle);
            const currentArticles = currentArticlesRes.data || [];

            // Add the new article to the list
            const newArticle = {
                id_m_bc: bcmArticle.id_m_bc,
                codart: newArticleToLotData.codart,
                designation: selectedArticle?.designation || '',
                prix_unitaire: parseFloat(newArticleToLotData.prix_unitaire) || 0,
                unite: selectedArticle?.code_unite || '',
                qte_globale: parseFloat(newArticleToLotData.qte_globale) || 0,
                repartition: newArticleToLotData.repartition.map(r => ({
                    id_beneficiaire: parseInt(r.codbeni),
                    qte: parseFloat(r.qte) || 0
                }))
            };

            // Validate that all numeric values are valid
            if (isNaN(newArticle.prix_unitaire) || isNaN(newArticle.qte_globale)) {
                throw new Error('Prix ou quantité invalide');
            }

            // Validate repartition quantities
            for (const rep of newArticle.repartition) {
                if (isNaN(rep.qte)) {
                    throw new Error('Quantité de répartition invalide');
                }
            }

            console.log('📤 Nouvel article pour le lot:', newArticle);

            const updatedArticles = [...currentArticles, newArticle];

            console.log('📤 Articles mis à jour pour le lot:', updatedArticles);

            // Save all articles (including the new one)
            await lotService.saveLotArticles(selectedLotForArticle, updatedArticles);

            // Refresh the page data
            const [detailRes, reportRes, artRes, cmdRes, recRes] = await Promise.all([
                marcheService.getMarcheFullDetail(id),
                marcheService.getMarcheReportData(id),
                marcheService.getMarcheArticles(id),
                commandeService.getCommandesByMarche(id),
                receptionService.getReceptionsByMarche(id)
            ]);
            setData(detailRes.data);
            setReport(reportRes.data.report || []);
            setMarketArticles(artRes.data.articles || []);
            setCommandes(cmdRes.data || []);
            setReceptions(recRes.data || []);

            setShowAddArticleToLotModal(false);
            setNewArticleToLotData({ codart: '', prix_unitaire: '', qte_globale: '', repartition: [] });
            alert('Article ajouté au lot avec succès !');
        } catch (err) {
            console.error('❌ Erreur complète:', err);
            console.error('❌ Réponse du serveur:', err.response);
            alert('Erreur lors de l\'ajout de l\'article: ' + (err.response?.data?.error || err.message));
        } finally {
            setSubmittingArticleToLot(false);
        }
    };

    const addBeneficiaireToRepartition = () => {
        setNewArticleToLotData(prev => ({
            ...prev,
            repartition: [...prev.repartition, { codbeni: '', qte: '' }]
        }));
    };

    const updateRepartition = (index, field, value) => {
        const newRepartition = [...newArticleToLotData.repartition];
        newRepartition[index] = { ...newRepartition[index], [field]: value };
        setNewArticleToLotData(prev => ({ ...prev, repartition: newRepartition }));
    };

    const removeBeneficiaireFromRepartition = (index) => {
        const newRepartition = [...newArticleToLotData.repartition];
        newRepartition.splice(index, 1);
        setNewArticleToLotData(prev => ({ ...prev, repartition: newRepartition }));
    };

    // Lot beneficiaries functions
    const loadLotBeneficiaries = async (lotId) => {
        try {
            const response = await lotService.getLotBeneficiaries(lotId);
            setLotBeneficiaries(prev => ({ ...prev, [lotId]: response.data }));
        } catch (error) {
            console.error('Erreur chargement bénéficiaires lot:', error);
        }
    };

    const handleShowLotBeneficiariesModal = async (lotId) => {
        setSelectedLotForBeneficiaries(lotId);
        await loadLotBeneficiaries(lotId);
        setNewLotBeneficiariesData(lotBeneficiaries[lotId] || []);
        setShowLotBeneficiariesModal(true);
    };

    const handleLotBeneficiariesChange = (index, field, value) => {
        const newData = [...newLotBeneficiariesData];
        newData[index] = { ...newData[index], [field]: value };
        setNewLotBeneficiariesData(newData);
    };

    const addLotBeneficiaryRow = () => {
        setNewLotBeneficiariesData([...newLotBeneficiariesData, {
            id_beneficiaire: '',
            quantite_totale: '',
            montant_total: ''
        }]);
    };

    const removeLotBeneficiaryRow = (index) => {
        const newData = [...newLotBeneficiariesData];
        newData.splice(index, 1);
        setNewLotBeneficiariesData(newData);
    };

    const handleSaveLotBeneficiaries = async () => {
        try {
            setSubmittingLotBeneficiaries(true);
            await lotService.saveLotBeneficiaries(selectedLotForBeneficiaries, newLotBeneficiariesData);
            await loadLotBeneficiaries(selectedLotForBeneficiaries);
            setShowLotBeneficiariesModal(false);
            alert('Allocations des bénéficiaires sauvegardées avec succès!');
        } catch (error) {
            console.error('Erreur sauvegarde bénéficiaires lot:', error);
            alert('Erreur lors de la sauvegarde: ' + (error.response?.data?.error || error.message));
        } finally {
            setSubmittingLotBeneficiaries(false);
        }
    };

    return (
        <Container fluid className="mt-4">
            {error && (
                <Alert variant="warning" className="mb-3">
                    <strong>Attention :</strong> Certaines données n'ont pas pu être chargées en raison de problèmes d'authentification ou de base de données.
                    Cependant, vous pouvez toujours utiliser les boutons pour ajouter des lots et articles.
                </Alert>
            )}
            <Card className="mb-4">
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <div>
                        <h4 className="mb-0">Détail du marché : Marché {marche.reference}</h4>
                        <p className="mb-0 text-muted">{marche.objet}</p>
                    </div>
                    <div>
                        <Button variant="outline-secondary" size="sm" onClick={() => navigate('/marches')} className="me-2">
                            <i className="bi bi-arrow-left"></i> Retour
                        </Button>
                        <Button variant="success" size="sm" onClick={handleShowCreateLotModal} className="me-2">
                            <i className="bi bi-plus-circle me-2"></i>Ajouter un Lot
                        </Button>
                        <Button variant="info" size="sm" onClick={() => navigate(`/marches/${id}/articles`)} className="me-2">
                            <i className="bi bi-boxes me-2"></i>Gérer Articles & Lots
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => navigate(`/marches/${id}/edit`)}>
                            <i className="bi bi-pencil-square me-2"></i>Éditer les Lots
                        </Button>
                    </div>
                </Card.Header>
                <Card.Body>
                    <p><strong>Date :</strong> {marche.date_doc} — <strong>Expiration :</strong> {marche.date_expiration}</p>
                    <p className="mb-0"><strong>Montant global du marché : {formatCurrency(computedTotalMarche)}</strong></p>
                </Card.Body>
            </Card>

            <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-3">
                <Tab eventKey="articles_prix" title={<span><i className="bi bi-tag-fill me-2"></i>Articles & Prix</span>}>
                    <Card>
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <strong>Liste des prix unitaires et quantités globales</strong>
                            <Button size="sm" variant="success" onClick={handleShowAddModal}>
                                <i className="bi bi-plus-circle me-1"></i> Ajouter un article
                            </Button>
                        </Card.Header>
                        <Card.Body>
                            <Table striped bordered hover responsive>
                                <thead className="table-light">
                                    <tr>
                                        <th>Code</th>
                                        <th>Désignation</th>
                                        <th className="text-end">Quantité Globale</th>
                                        <th className="text-end">Prix Unitaire (TND)</th>
                                        <th className="text-end">Total (TND)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {marketArticles.length === 0 ? (
                                        <tr><td colSpan="5" className="text-center text-muted">Aucun article défini.</td></tr>
                                    ) : (
                                        marketArticles.map((art, idx) => (
                                            <tr key={idx}>
                                                <td>{art.codart}</td>
                                                <td>{art.article_designation}</td>
                                                <td className="text-end">{Number(art.qte_demandee).toLocaleString()}</td>
                                                <td className="text-end">{Number(art.prix_unitaire).toLocaleString()}</td>
                                                <td className="text-end">{(Number(art.qte_demandee) * Number(art.prix_unitaire)).toLocaleString()}</td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="table-secondary fw-bold">
                                        <td colSpan="4" className="text-end">TOTAL MARCHÉ</td>
                                        <td className="text-end">{computedTotalMarche.toLocaleString()} TND</td>
                                    </tr>
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Tab>

                <Tab eventKey="lots" title={<span><i className="bi bi-grid-3x3-gap-fill me-2"></i>Composition des Lots</span>}>
                    {computedLots.map(lot => (
                        <Card key={lot.id_lot} className="mb-3">
                            <Card.Header className="d-flex justify-content-between align-items-center">
                                <div>
                                    <strong>Lot {lot.nom_lot}</strong> ({lot.ref_lot}) — Montant lot : {formatCurrency(lot.total_lot)}
                                </div>
                                <div>
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        className="me-2"
                                        onClick={() => handleShowLotBeneficiariesModal(lot.id_lot)}
                                    >
                                        <i className="bi bi-people me-1"></i>Gérer Bénéficiaires
                                    </Button>
                                    <Button
                                        variant="outline-success"
                                        size="sm"
                                        onClick={() => handleShowAddArticleToLotModal(lot.id_lot)}
                                    >
                                        <i className="bi bi-plus-circle me-1"></i>Ajouter un Article
                                    </Button>
                                </div>
                            </Card.Header>
                            <Card.Body>
                                {/* Lot-level beneficiary allocations */}
                                {lotBeneficiaries[lot.id_lot] && lotBeneficiaries[lot.id_lot].length > 0 && (
                                    <div className="mb-4">
                                        <h6>Allocations globales du lot par bénéficiaire</h6>
                                        <Table striped bordered size="sm" className="mb-3">
                                            <thead className="table-info">
                                                <tr>
                                                    <th>Bénéficiaire</th>
                                                    <th className="text-end">Quantité Totale</th>
                                                    <th className="text-end">Montant Total</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {lotBeneficiaries[lot.id_lot].map((benef, idx) => (
                                                    <tr key={idx}>
                                                        <td><strong>{benef.nom_beneficiaire}</strong></td>
                                                        <td className="text-end">{parseFloat(benef.quantite_totale).toLocaleString()}</td>
                                                        <td className="text-end">{formatCurrency(benef.montant_total)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}

                                {/* Article-level allocations */}
                                <h6>Détail par article</h6>
                                {lot.articles.map(article => (
                                    <div key={article.codart} className="mb-3 border-bottom pb-3">
                                        <h6>Article {article.codart} — {article.designation}</h6>
                                        <p className="mb-2">
                                            Qté globale : {article.qte_globale.toLocaleString()} | PU : {formatCurrency(article.prix_unitaire)} | Montant : {formatCurrency(article.montant_article_lot)}
                                        </p>
                                        <Table striped bordered size="sm">
                                            <thead>
                                                <tr><th>Bénéficiaire</th><th className="text-end">Qté</th><th className="text-end">Montant</th></tr>
                                            </thead>
                                            <tbody>
                                                {article.repartition.map((r, idx) => (
                                                    <tr key={idx}>
                                                        <td>{r.beneficiaire}</td>
                                                        <td className="text-end">{r.qte.toLocaleString()}</td>
                                                        <td className="text-end">{formatCurrency(r.montant)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                ))}
                            </Card.Body>
                        </Card>
                    ))}
                </Tab>

                <Tab eventKey="beneficiaires" title={<span><i className="bi bi-people-fill me-2"></i>Totaux par Bénéficiaire</span>}>
                    <Card>
                        <Card.Header><strong>Totaux par bénéficiaire (tous les lots)</strong></Card.Header>
                        <Card.Body>
                            <Table striped bordered hover>
                                <thead>
                                    <tr><th>Bénéficiaire</th><th className="text-end">Montant total (DT)</th></tr>
                                </thead>
                                <tbody>
                                    {beneficiaryEntries.map(([ben, vals]) => (
                                        <tr key={ben}>
                                            <td>{ben}</td>
                                            <td className="text-end">{formatCurrency(vals.montant)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Tab>

                <Tab eventKey="execution" title={<span><i className="bi bi-graph-up me-2"></i>Suivi d'Exécution</span>}>
                    <Card>
                        <Card.Header><strong>Rapport d'exécution par article</strong></Card.Header>
                        <Card.Body>
                            <Table striped bordered hover>
                                <thead>
                                    <tr>
                                        <th>Article</th>
                                        <th className="text-end">Qté Allouée</th>
                                        <th className="text-end">Qté Commandée</th>
                                        <th className="text-end">Reste à Commander</th>
                                        <th className="text-center">Taux de Commande</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {report && report.map(item => (
                                        <tr key={item.codart}>
                                            <td>{item.codart} - {item.designation}</td>
                                            <td className="text-end">{Number(item.total_qte_allouee || 0).toLocaleString()}</td>
                                            <td className="text-end">{Number(item.total_qte_commandee || 0).toLocaleString()}</td>
                                            <td className="text-end">{Number(item.reste_a_commander || 0).toLocaleString()}</td>
                                            <td className="text-center">
                                                <Badge bg={item.taux_commande >= 100 ? 'success' : 'primary'}>
                                                    {item.taux_commande.toFixed(2)} %
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Tab>

                <Tab eventKey="commandes" title={<span><i className="bi bi-receipt me-2"></i>Ordres de Livraison</span>}>
                    <Card>
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <strong>Liste des Commandes / Ordres de Livraison</strong>
                            <Button variant="primary" size="sm" onClick={handleShowCmdModal}>
                                <i className="bi bi-plus-lg me-2"></i>Nouvel Ordre
                            </Button>
                        </Card.Header>
                        <Card.Body>
                            {commandes.length === 0 ? (
                                <Alert variant="info">Aucune commande enregistrée pour ce marché.</Alert>
                            ) : (
                                <Table striped bordered hover>
                                    <thead>
                                        <tr>
                                            <th>Référence</th>
                                            <th>Date</th>
                                            <th>Observation</th>
                                            <th>Nb Articles</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {commandes.map(cmd => (
                                            <tr key={cmd.numcommande}>
                                                <td>{cmd.reference}</td>
                                                <td>{new Date(cmd.datcommande).toLocaleDateString()}</td>
                                                <td>{cmd.observation}</td>
                                                <td>{cmd.nb_articles}</td>
                                                <td>
                                                    <Button variant="outline-info" size="sm" className="me-2" title="Voir détails (TODO)">
                                                        <i className="bi bi-eye"></i>
                                                    </Button>
                                                    <Button variant="outline-secondary" size="sm" title="Imprimer" onClick={() => handlePrintCommande(cmd.numcommande)}>
                                                        <i className="bi bi-printer"></i>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card.Body>
                    </Card>
                </Tab>



                <Tab eventKey="receptions" title={<span><i className="bi bi-box-seam me-2"></i>Livraisons / Réceptions</span>}>
                    <Card>
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <strong>Historique des Réceptions</strong>
                            <Button variant="success" size="sm" onClick={() => setShowRecModal(true)}>
                                <i className="bi bi-plus-lg me-2"></i>Nouvelle Réception
                            </Button>
                        </Card.Header>
                        <Card.Body>
                            {receptions.length === 0 ? (
                                <Alert variant="info">Aucune réception enregistrée.</Alert>
                            ) : (
                                <Table striped bordered hover>
                                    <thead>
                                        <tr>
                                            <th>Date Réception</th>
                                            <th>Réf Command</th>
                                            <th>Réf BL</th>
                                            <th>Réf PV</th>
                                            <th>Observation</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {receptions.map(r => (
                                            <tr key={r.id}>
                                                <td>{new Date(r.date_reception).toLocaleDateString()}</td>
                                                <td>{r.ref_commande}</td>
                                                <td>{r.reference_bl} ({r.date_bl ? new Date(r.date_bl).toLocaleDateString() : '-'})</td>
                                                <td>{r.reference_pv}</td>
                                                <td>{r.observation}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card.Body>
                    </Card>
                </Tab>

                <Tab eventKey="avenants" title={<span><i className="bi bi-file-earmark-plus me-2"></i>Avenants</span>}>
                    <Card><Card.Body><Alert variant="secondary">Section en construction.</Alert></Card.Body></Card>
                </Tab>
            </Tabs>

            {/* Modal Ajout Article */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Ajouter un article au marché</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleAddArticle}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Article</Form.Label>
                            <Form.Select
                                value={newArticleData.codart}
                                onChange={(e) => setNewArticleData({ ...newArticleData, codart: e.target.value })}
                                required
                            >
                                <option value="">-- Sélectionner un article --</option>
                                {availableArticles.map(a => (
                                    <option key={a.codart} value={a.codart}>
                                        {a.codart} - {a.designation} ({a.nom_unite})
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Quantité Globale</Form.Label>
                            <Form.Control
                                type="number"
                                value={newArticleData.qte_demandee}
                                onChange={(e) => setNewArticleData({ ...newArticleData, qte_demandee: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Prix Unitaire (DT)</Form.Label>
                            <Form.Control
                                type="number"
                                step="0.001"
                                value={newArticleData.prix_unitaire}
                                onChange={(e) => setNewArticleData({ ...newArticleData, prix_unitaire: e.target.value })}
                                required
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>Annuler</Button>
                        <Button variant="primary" type="submit" disabled={submittingArticle}>
                            {submittingArticle ? <Spinner size="sm" animation="border" /> : 'Ajouter'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Création Commande */}
            <Modal show={showCmdModal} onHide={() => setShowCmdModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Nouvel Ordre de Livraison</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleCreateCommande}>
                    <Modal.Body>
                        <div className="mb-3 p-3 bg-light border rounded">
                            <div className="row">
                                <div className="col-md-6">
                                    <small className="text-muted">Numéro de Commande</small>
                                    <div className="fw-bold">{newCmdData.reference}</div>
                                </div>
                                <div className="col-md-6">
                                    <small className="text-muted">Date de Création</small>
                                    <div className="fw-bold">{new Date(newCmdData.date_commande).toLocaleDateString('fr-TN')}</div>
                                </div>
                            </div>
                        </div>

                        <div className="row mb-3">
                            <div className="col-md-6">
                                <Form.Label>Référence Marché</Form.Label>
                                <Form.Control value={marche?.reference || ''} disabled />
                            </div>
                            <div className="col-md-6">
                                <Form.Label>Lot <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    required
                                    value={newCmdData.id_lot}
                                    onChange={e => handleLotChange(e.target.value)}
                                >
                                    <option value="">-- Sélectionner un lot --</option>
                                    {availableLots.map(lot => (
                                        <option key={lot.id_lot} value={lot.id_lot}>
                                            {lot.numero_lot} - {lot.designation}
                                        </option>
                                    ))}
                                </Form.Select>
                            </div>
                        </div>

                        <div className="row mb-3">
                            <div className="col-md-6">
                                <Form.Label>Bénéficiaire <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    required
                                    value={newCmdData.codbeni}
                                    onChange={e => handleBeneficiaireChange(e.target.value)}
                                    disabled={!newCmdData.id_lot}
                                >
                                    <option value="">-- Sélectionner un bénéficiaire --</option>
                                    {beneficiaires.map(ben => (
                                        <option key={ben.codbeni} value={ben.codbeni}>
                                            {ben.nom_beneficiaire}
                                        </option>
                                    ))}
                                </Form.Select>
                            </div>
                            <div className="col-md-6">
                                <Form.Label>Observation</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={1}
                                    value={newCmdData.observation}
                                    onChange={e => setNewCmdData({ ...newCmdData, observation: e.target.value })}
                                />
                            </div>
                        </div>

                        <hr />
                        <h6>Sélection des articles à commander</h6>
                        {!newCmdData.codbeni ? (
                            <Alert variant="info">Veuillez d'abord sélectionner un lot et un bénéficiaire.</Alert>
                        ) : filteredArticles.length === 0 ? (
                            <Alert variant="warning">Aucun article disponible pour ce lot et bénéficiaire.</Alert>
                        ) : (
                            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                <Table size="sm" bordered hover>
                                    <thead className="table-light sticky-top" style={{ top: 0 }}>
                                        <tr>
                                            <th>Article</th>
                                            <th style={{ width: '120px' }} className="text-end">Qté Disponible</th>
                                            <th style={{ width: '150px' }} className="text-end">Qté à Commander</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredArticles.map(art => (
                                            <tr key={art.codart}>
                                                <td>
                                                    <div className="form-check">
                                                        <input
                                                            className="form-check-input"
                                                            type="checkbox"
                                                            id={`chk-${art.codart}`}
                                                            checked={!!newCmdData.selectedArticles[art.codart]}
                                                            onChange={e => {
                                                                const newSel = { ...newCmdData.selectedArticles };
                                                                if (e.target.checked) {
                                                                    newSel[art.codart] = ''; // Init empty
                                                                } else {
                                                                    delete newSel[art.codart];
                                                                }
                                                                setNewCmdData({ ...newCmdData, selectedArticles: newSel });
                                                            }}
                                                        />
                                                        <label className="form-check-label" htmlFor={`chk-${art.codart}`}>
                                                            {art.codart} - {art.designation}
                                                        </label>
                                                    </div>
                                                </td>
                                                <td className="text-end">{Number(art.qte_disponible).toLocaleString()}</td>
                                                <td>
                                                    {newCmdData.selectedArticles[art.codart] !== undefined && (
                                                        <Form.Control
                                                            size="sm"
                                                            type="number"
                                                            value={newCmdData.selectedArticles[art.codart]}
                                                            onChange={e => {
                                                                const val = e.target.value;
                                                                setNewCmdData(prev => ({
                                                                    ...prev,
                                                                    selectedArticles: {
                                                                        ...prev.selectedArticles,
                                                                        [art.codart]: val
                                                                    }
                                                                }));
                                                            }}
                                                            placeholder="Qté"
                                                        />
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCmdModal(false)}>Annuler</Button>
                        <Button variant="primary" type="submit" disabled={submittingCmd}>
                            {submittingCmd ? <Spinner size="sm" animation="border" /> : 'Créer l\'ordre'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Création Réception */}
            <Modal show={showRecModal} onHide={() => setShowRecModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Saisir une Réception</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleCreateReception}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Commande Concernée</Form.Label>
                            <Form.Select
                                value={recFormData.id_commande}
                                onChange={(e) => handleCommandSelection(e.target.value)}
                                required
                            >
                                <option value="">-- Sélectionner une commande --</option>
                                {commandes.map(c => (
                                    <option key={c.numcommande} value={c.numcommande}>
                                        {c.reference} du {new Date(c.datcommande).toLocaleDateString()}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        {selectedCommandDetails && (
                            <>
                                <div className="row mb-3">
                                    <div className="col-md-6">
                                        <Form.Label>N° BL</Form.Label>
                                        <Form.Control
                                            value={recFormData.reference_bl}
                                            onChange={e => setRecFormData({ ...recFormData, reference_bl: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <Form.Label>Date BL</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={recFormData.date_bl}
                                            onChange={e => setRecFormData({ ...recFormData, date_bl: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <div className="row mb-3">
                                    <div className="col-md-6">
                                        <Form.Label>Réf PV Réception</Form.Label>
                                        <Form.Control
                                            placeholder="ex: PV n°.../Bénéf..."
                                            value={recFormData.reference_pv}
                                            onChange={e => setRecFormData({ ...recFormData, reference_pv: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <Form.Label>Date Réception</Form.Label>
                                        <Form.Control
                                            type="date"
                                            required
                                            value={recFormData.date_reception}
                                            onChange={e => setRecFormData({ ...recFormData, date_reception: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <h6>Articles à réceptionner (D'après la commande)</h6>
                                <Table size="sm" bordered>
                                    <thead className="table-light">
                                        <tr>
                                            <th>Article</th>
                                            <th className="text-end">Qté Commandée</th>
                                            <th className="text-end" style={{ width: '150px' }}>Qté Reçue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedCommandDetails.articles.map(art => (
                                            <tr key={art.codart}>
                                                <td>{art.codart} - {art.designation}</td>
                                                <td className="text-end">{Number(art.quantite).toLocaleString()}</td>
                                                <td>
                                                    <Form.Control
                                                        type="number"
                                                        size="sm"
                                                        placeholder="Reçu"
                                                        value={recFormData.articles[art.codart] || ''}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            setRecFormData(prev => ({
                                                                ...prev,
                                                                articles: {
                                                                    ...prev.articles,
                                                                    [art.codart]: val
                                                                }
                                                            }));
                                                        }}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRecModal(false)}>Annuler</Button>
                        <Button variant="primary" type="submit" disabled={submittingRec}>
                            {submittingRec ? <Spinner size="sm" animation="border" /> : 'Enregistrer Réception'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Création Lot */}
            <Modal show={showCreateLotModal} onHide={() => !submittingLot && setShowCreateLotModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Créer un Nouveau Lot</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleCreateLot}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Nom du Lot <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Ex: Bizerte, Tunis, Sfax..."
                                value={newLotData.nom_lot}
                                onChange={(e) => setNewLotData({ ...newLotData, nom_lot: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Préfixe <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Ex: B, T, S..."
                                value={newLotData.prefixe}
                                onChange={(e) => setNewLotData({ ...newLotData, prefixe: e.target.value.toUpperCase() })}
                                maxLength={2}
                                required
                            />
                            <Form.Text className="text-muted">
                                Préfixe utilisé pour générer la référence du lot (max 2 caractères)
                            </Form.Text>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateLotModal(false)} disabled={submittingLot}>
                            Annuler
                        </Button>
                        <Button variant="primary" type="submit" disabled={submittingLot || !newLotData.nom_lot || !newLotData.prefixe}>
                            {submittingLot ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Création...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-check-circle me-2"></i>
                                    Créer le Lot
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Ajout Article à Lot */}
            <Modal show={showAddArticleToLotModal} onHide={() => !submittingArticleToLot && setShowAddArticleToLotModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Ajouter un Article au Lot</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleAddArticleToLot}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Article <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={newArticleToLotData.codart}
                                onChange={(e) => {
                                    const selectedArticle = availableArticlesForLot.find(a => a.codart === e.target.value);
                                    setNewArticleToLotData({
                                        ...newArticleToLotData,
                                        codart: e.target.value,
                                        prix_unitaire: selectedArticle ? selectedArticle.pu || '' : '', // Pre-fill with existing price
                                        qte_globale: selectedArticle ? '100' : '' // Default quantity
                                    });
                                }}
                                required
                            >
                                <option value="">
                                    {availableArticlesForLot.length === 0 ? '-- Chargement des articles...' : '-- Sélectionner un article --'}
                                </option>
                                {availableArticlesForLot.map(a => (
                                    <option key={a.codart} value={a.codart}>
                                        {a.codart} - {a.designation} (Prix actuel: {a.pu || 'N/A'} TND, Famille: {a.famille})
                                    </option>
                                ))}
                            </Form.Select>
                            {availableArticlesForLot.length === 0 && (
                                <Form.Text className="text-muted">
                                    <small>Si aucun article n'apparaît, vérifiez que des articles existent dans votre base de données.</small>
                                </Form.Text>
                            )}
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Prix Unitaire pour ce Marché (TND) <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="number"
                                step="0.001"
                                value={newArticleToLotData.prix_unitaire}
                                onChange={(e) => setNewArticleToLotData({ ...newArticleToLotData, prix_unitaire: e.target.value })}
                                placeholder="Saisir le prix pour ce marché"
                                required
                            />
                            <Form.Text className="text-muted">
                                Prix spécifique à ce marché (peut différer du prix standard de l'article)
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Quantité Globale pour le Lot <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                value={newArticleToLotData.qte_globale}
                                onChange={(e) => setNewArticleToLotData({ ...newArticleToLotData, qte_globale: e.target.value })}
                                required
                            />
                        </Form.Group>

                        <hr />
                        <h6>Répartition par Bénéficiaire <span className="text-danger">*</span></h6>
                        <p className="text-muted small">La somme des quantités réparties doit être égale à la quantité globale ({newArticleToLotData.qte_globale || 0})</p>

                        {(availableBeneficiaries.length === 0) && (
                            <Alert variant="warning" className="mb-3">
                                <small>⚠️ Aucun bénéficiaire disponible dans la base de données.</small>
                            </Alert>
                        )}

                        {newArticleToLotData.repartition.map((rep, index) => (
                            <div key={index} className="d-flex align-items-center mb-2">
                                <Form.Select
                                    className="me-2"
                                    style={{ flex: 2 }}
                                    value={rep.codbeni}
                                    onChange={(e) => updateRepartition(index, 'codbeni', e.target.value)}
                                    required
                                    disabled={availableBeneficiaries.length === 0}
                                >
                                    <option value="">
                                        {availableBeneficiaries.length === 0 ? '-- Aucun bénéficiaire disponible --' : '-- Bénéficiaire --'}
                                    </option>
                                    {availableBeneficiaries.map(b => (
                                        <option key={b.id_beneficiaire} value={b.id_beneficiaire}>
                                            {b.nom}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    placeholder="Quantité"
                                    style={{ flex: 1 }}
                                    className="me-2"
                                    value={rep.qte}
                                    onChange={(e) => updateRepartition(index, 'qte', e.target.value)}
                                    required
                                    disabled={availableBeneficiaries.length === 0}
                                />
                                <Button
                                    variant="outline-danger"
                                    size="sm"
                                    onClick={() => removeBeneficiaireFromRepartition(index)}
                                    disabled={availableBeneficiaries.length === 0}
                                >
                                    <i className="bi bi-trash"></i>
                                </Button>
                            </div>
                        ))}

                        <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={addBeneficiaireToRepartition}
                            className="mt-2"
                            disabled={availableBeneficiaries.length === 0}
                        >
                            <i className="bi bi-plus-circle me-1"></i>Ajouter un Bénéficiaire
                        </Button>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddArticleToLotModal(false)} disabled={submittingArticleToLot}>
                            Annuler
                        </Button>
                        <Button variant="primary" type="submit" disabled={submittingArticleToLot}>
                            {submittingArticleToLot ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Ajout...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-check-circle me-2"></i>
                                    Ajouter l'Article
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Gestion Bénéficiaires Lot */}
            <Modal show={showLotBeneficiariesModal} onHide={() => !submittingLotBeneficiaries && setShowLotBeneficiariesModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Gestion des allocations de bénéficiaires pour le lot</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Alert variant="info">
                        <small>Définissez les quantités et montants totaux alloués à chaque bénéficiaire pour ce lot.
                        Ces allocations serviront de contraintes pour les répartitions par article.</small>
                    </Alert>

                    <Table striped bordered hover size="sm" className="mb-3">
                        <thead className="table-primary">
                            <tr>
                                <th>Bénéficiaire</th>
                                <th className="text-end">Quantité Totale</th>
                                <th className="text-end">Montant Total (TND)</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {newLotBeneficiariesData.map((benef, index) => (
                                <tr key={index}>
                                    <td>
                                        <Form.Select
                                            size="sm"
                                            value={benef.id_beneficiaire}
                                            onChange={(e) => handleLotBeneficiariesChange(index, 'id_beneficiaire', e.target.value)}
                                            required
                                        >
                                            <option value="">-- Sélectionner --</option>
                                            {availableBeneficiaries.map(b => (
                                                <option key={b.id_beneficiaire} value={b.id_beneficiaire}>
                                                    {b.nom}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="number"
                                            size="sm"
                                            step="0.01"
                                            value={benef.quantite_totale}
                                            onChange={(e) => handleLotBeneficiariesChange(index, 'quantite_totale', e.target.value)}
                                            placeholder="0.00"
                                            required
                                        />
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="number"
                                            size="sm"
                                            step="0.01"
                                            value={benef.montant_total}
                                            onChange={(e) => handleLotBeneficiariesChange(index, 'montant_total', e.target.value)}
                                            placeholder="0.00"
                                            required
                                        />
                                    </td>
                                    <td className="text-center">
                                        <Button
                                            variant="outline-danger"
                                            size="sm"
                                            onClick={() => removeLotBeneficiaryRow(index)}
                                        >
                                            <i className="bi bi-trash"></i>
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>

                    <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={addLotBeneficiaryRow}
                        className="mb-3"
                    >
                        <i className="bi bi-plus-circle me-1"></i>Ajouter un bénéficiaire
                    </Button>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowLotBeneficiariesModal(false)}
                        disabled={submittingLotBeneficiaries}
                    >
                        Annuler
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSaveLotBeneficiaries}
                        disabled={submittingLotBeneficiaries}
                    >
                        {submittingLotBeneficiaries ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Sauvegarde...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check-circle me-2"></i>
                                Sauvegarder
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container >
    );
};

export default MarcheDetailPage;
