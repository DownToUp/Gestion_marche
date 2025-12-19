-- ============================================================================
-- STRUCTURE DE BASE DE DONNÉES OPTIMISÉE POUR LES ACHATS PAR LOTS ET BÉNÉFICIAIRES
-- ============================================================================
-- Cette structure permet de gérer les achats (MARCHE, BCM, AVENANT) avec répartition
-- par lots géographiques et allocation aux bénéficiaires.

-- ============================================================================
-- TABLES DE RÉFÉRENCE (existantes, à conserver)
-- ============================================================================

-- Fournisseurs
CREATE TABLE fournisseur (
    codfour SERIAL PRIMARY KEY,
    abrfour VARCHAR(50),
    designation VARCHAR(150),
    adresse VARCHAR(200),
    tel VARCHAR(20),
    fax VARCHAR(20),
    representant VARCHAR(100),
    email VARCHAR(100)
);

-- Bénéficiaires (destinataires des articles)
CREATE TABLE beneficiaire (
    codbeni SERIAL PRIMARY KEY,
    beneficiaire VARCHAR(150) NOT NULL
);

-- Familles d'articles
CREATE TABLE famille (
    codfam SERIAL PRIMARY KEY,
    famille VARCHAR(100),
    codclas INTEGER
);

-- Unités de mesure
CREATE TABLE unite (
    codunite SERIAL PRIMARY KEY,
    designation VARCHAR(100) NOT NULL
);

-- Catalogue d'articles
CREATE TABLE article (
    codart VARCHAR(50) PRIMARY KEY,  -- Changé en VARCHAR pour plus de flexibilité
    designation VARCHAR(150) NOT NULL,
    codfam INTEGER REFERENCES famille(codfam),
    unite INTEGER REFERENCES unite(codunite),
    pu NUMERIC(12,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Projets
CREATE TABLE projet (
    num SERIAL PRIMARY KEY,
    designation VARCHAR(255) NOT NULL,
    codbeni INTEGER REFERENCES beneficiaire(codbeni),
    nrtnrj VARCHAR(100)
);

-- Utilisateurs
CREATE TABLE utilisateur (
    id_user SERIAL PRIMARY KEY,
    nom_complet VARCHAR(100) NOT NULL,
    login VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    bureau VARCHAR(100),
    avatar_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT now(),
    last_login TIMESTAMP
);

-- ============================================================================
-- TABLES PRINCIPALES POUR LES ACHATS
-- ============================================================================

-- Table unifiée pour tous les types d'achats (MARCHE, BCM, AVENANT)
CREATE TABLE marche_unified (
    id SERIAL PRIMARY KEY,
    reference VARCHAR(150) UNIQUE NOT NULL,
    type_achat VARCHAR(50) NOT NULL CHECK (type_achat IN ('MARCHE', 'BCM', 'AVENANT')),
    objet VARCHAR(200),
    date_marche DATE,
    montant NUMERIC(14,2),
    fournisseur VARCHAR(150),  -- Nom du fournisseur (pour recherche)
    code_famille INTEGER REFERENCES famille(codfam),
    etat VARCHAR(50) DEFAULT 'en_cours',
    observation TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Pour les avenants
    id_marche_parent INTEGER REFERENCES marche_unified(id),  -- Si c'est un avenant
    date_demande DATE,
    etat_avenant VARCHAR(50) DEFAULT 'en_attente' CHECK (etat_avenant IN ('en_attente', 'accepte', 'refuse')),
    date_reponse DATE,
    justificatif_path VARCHAR(255),
    created_by_user_id INTEGER REFERENCES utilisateur(id_user)
);

-- Articles liés aux achats (prix et quantités globales par achat)
CREATE TABLE article_marche_bcm (
    id_m_bc SERIAL PRIMARY KEY,
    id_marche INTEGER NOT NULL REFERENCES marche_unified(id) ON DELETE CASCADE,
    codart VARCHAR(50) NOT NULL REFERENCES article(codart) ON DELETE RESTRICT,
    prix NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (prix >= 0),
    unite VARCHAR(50),
    quantite_totale NUMERIC(12,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(id_marche, codart)  -- Un article ne peut apparaître qu'une fois par achat
);

-- ============================================================================
-- TABLES POUR LA GESTION PAR LOTS
-- ============================================================================

-- Lots (emplacements géographiques)
CREATE TABLE lot (
    id_lot SERIAL PRIMARY KEY,
    id_marche INTEGER NOT NULL REFERENCES marche_unified(id) ON DELETE CASCADE,
    nom_lot VARCHAR(100) NOT NULL,  -- ex: "Bizerte", "Sousse", "Tunis"
    prefixe VARCHAR(5) NOT NULL,     -- ex: "BIZ", "SOU"
    ref_lot VARCHAR(50) NOT NULL,    -- ex: "BIZ-MARCHE-001-2025"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(id_marche, nom_lot)  -- Un nom de lot unique par marché
);

-- Articles dans les lots (quantités globales par lot)
CREATE TABLE lot_article (
    id_lot_article SERIAL PRIMARY KEY,
    id_lot INTEGER NOT NULL REFERENCES lot(id_lot) ON DELETE CASCADE,
    id_m_bc INTEGER NOT NULL REFERENCES article_marche_bcm(id_m_bc) ON DELETE CASCADE,
    qte_globale NUMERIC(12,2) NOT NULL CHECK (qte_globale >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(id_lot, id_m_bc)  -- Un article par lot
);

-- Allocation des articles aux bénéficiaires dans chaque lot
CREATE TABLE lot_article_benef (
    id_lot_article_benef SERIAL PRIMARY KEY,
    id_lot_article INTEGER NOT NULL REFERENCES lot_article(id_lot_article) ON DELETE CASCADE,
    id_beneficiaire INTEGER NOT NULL REFERENCES beneficiaire(codbeni),
    qte_affectee NUMERIC(12,2) NOT NULL CHECK (qte_affectee >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(id_lot_article, id_beneficiaire)  -- Un bénéficiaire par article/lot
);

-- ============================================================================
-- TABLES POUR LES COMMANDES ET RÉCEPTIONS
-- ============================================================================

-- Commandes (ordres de livraison) - liées à lot + bénéficiaire
CREATE TABLE commande (
    numcommande SERIAL PRIMARY KEY,
    reference VARCHAR(150),
    datcommande DATE,
    codfour INTEGER REFERENCES fournisseur(codfour),
    num_projet INTEGER REFERENCES projet(num),
    observation TEXT,
    codbeni INTEGER REFERENCES beneficiaire(codbeni),  -- Pour compatibilité
    id_marche INTEGER REFERENCES marche_unified(id),
    cod_projet INTEGER REFERENCES projet(num),

    -- NOUVEAUX CHAMPS POUR LOTS ET BÉNÉFICIAIRES
    id_lot INTEGER REFERENCES lot(id_lot) ON DELETE SET NULL,
    id_beneficiaire INTEGER REFERENCES beneficiaire(codbeni) ON DELETE SET NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Articles commandés (détail des commandes)
CREATE TABLE artcommande (
    id SERIAL PRIMARY KEY,  -- Changé pour plus de flexibilité
    numcommande INTEGER NOT NULL REFERENCES commande(numcommande) ON DELETE CASCADE,
    codart VARCHAR(50) NOT NULL REFERENCES article(codart),
    quantite NUMERIC(12,2),
    marche_id INTEGER REFERENCES marche_unified(id),
    id_lot_article_benef INTEGER REFERENCES lot_article_benef(id_lot_article_benef) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(numcommande, codart, id_lot_article_benef)  -- Évite les doublons
);

-- Réceptions (livraisons reçues)
CREATE TABLE reception (
    id SERIAL PRIMARY KEY,
    id_commande INTEGER REFERENCES commande(numcommande) ON DELETE CASCADE,
    date_reception DATE DEFAULT CURRENT_DATE,
    reference_bl VARCHAR(255),
    date_bl DATE,
    reference_pv VARCHAR(255),
    observation TEXT,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- NOUVEAUX CHAMPS POUR LOTS ET BÉNÉFICIAIRES
    id_lot INTEGER REFERENCES lot(id_lot) ON DELETE SET NULL,
    id_beneficiaire INTEGER REFERENCES beneficiaire(codbeni) ON DELETE SET NULL
);

-- Lignes de réception (articles reçus)
CREATE TABLE ligne_reception (
    id SERIAL PRIMARY KEY,
    id_reception INTEGER NOT NULL REFERENCES reception(id) ON DELETE CASCADE,
    codart VARCHAR(50) REFERENCES article(codart),
    quantite DECIMAL(15,2) DEFAULT 0,
    prix_unitaire DECIMAL(15,2) DEFAULT 0,
    id_lot_article_benef INTEGER REFERENCES lot_article_benef(id_lot_article_benef) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- TABLES POUR LES BESOINS ET SUIVI
-- ============================================================================

-- États de besoin
CREATE TABLE etatbesoin (
    num SERIAL PRIMARY KEY,
    codbeni INTEGER REFERENCES beneficiaire(codbeni),
    date DATE,
    projet VARCHAR(150),
    reference VARCHAR(150)
);

-- Articles dans les états de besoin
CREATE TABLE artetatbesoin (
    num INTEGER REFERENCES etatbesoin(num) ON DELETE CASCADE,
    codbeni INTEGER REFERENCES beneficiaire(codbeni),
    codart VARCHAR(50) REFERENCES article(codart),
    qteall NUMERIC(12,2),
    PRIMARY KEY (num, codart)
);

-- Suivi des articles (mouvements)
CREATE TABLE suiviart (
    codart VARCHAR(50) REFERENCES article(codart),
    date DATE NOT NULL,
    typemvvt VARCHAR(50),
    codbeni INTEGER REFERENCES beneficiaire(codbeni),
    projet INTEGER REFERENCES projet(num),
    qtemvvt NUMERIC(12,2),
    reference VARCHAR(100),
    PRIMARY KEY (codart, date, codbeni)
);

-- ============================================================================
-- TABLES ANNEXES (existantes, à conserver)
-- ============================================================================

-- Notifications
CREATE TABLE notifications (
    id_notification SERIAL PRIMARY KEY,
    id_user INTEGER,
    message TEXT NOT NULL,
    type VARCHAR(20) DEFAULT 'info',
    is_read BOOLEAN DEFAULT false,
    link VARCHAR(255),
    created_at TIMESTAMP DEFAULT now()
);

-- ============================================================================
-- INDEXES POUR PERFORMANCES
-- ============================================================================

-- Index sur les recherches fréquentes
CREATE INDEX idx_marche_unified_type_etat ON marche_unified(type_achat, etat);
CREATE INDEX idx_marche_unified_reference ON marche_unified(reference);
CREATE INDEX idx_article_marche_bcm_id_marche ON article_marche_bcm(id_marche);
CREATE INDEX idx_article_marche_bcm_codart ON article_marche_bcm(codart);

CREATE INDEX idx_lot_id_marche ON lot(id_marche);
CREATE INDEX idx_lot_article_id_lot ON lot_article(id_lot);
CREATE INDEX idx_lot_article_id_m_bc ON lot_article(id_m_bc);
CREATE INDEX idx_lot_article_benef_id_lot_article ON lot_article_benef(id_lot_article);
CREATE INDEX idx_lot_article_benef_id_beneficiaire ON lot_article_benef(id_beneficiaire);

CREATE INDEX idx_commande_id_marche ON commande(id_marche);
CREATE INDEX idx_commande_id_lot ON commande(id_lot);
CREATE INDEX idx_commande_id_beneficiaire ON commande(id_beneficiaire);
CREATE INDEX idx_artcommande_numcommande ON artcommande(numcommande);
CREATE INDEX idx_artcommande_codart ON artcommande(codart);

CREATE INDEX idx_reception_id_commande ON reception(id_commande);
CREATE INDEX idx_reception_id_lot ON reception(id_lot);
CREATE INDEX idx_reception_id_beneficiaire ON reception(id_beneficiaire);
CREATE INDEX idx_ligne_reception_id_reception ON ligne_reception(id_reception);
CREATE INDEX idx_ligne_reception_codart ON ligne_reception(codart);

-- ============================================================================
-- TRIGGERS POUR MISE À JOUR AUTOMATIQUE
-- ============================================================================

-- Trigger pour updated_at sur marche_unified
CREATE OR REPLACE FUNCTION update_marche_unified_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_marche_unified_updated_at ON marche_unified;
CREATE TRIGGER trigger_update_marche_unified_updated_at
    BEFORE UPDATE ON marche_unified
    FOR EACH ROW
    EXECUTE FUNCTION update_marche_unified_updated_at();

-- Trigger pour updated_at sur article_marche_bcm
CREATE OR REPLACE FUNCTION update_article_marche_bcm_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_article_marche_bcm_updated_at ON article_marche_bcm;
CREATE TRIGGER trigger_update_article_marche_bcm_updated_at
    BEFORE UPDATE ON article_marche_bcm
    FOR EACH ROW
    EXECUTE FUNCTION update_article_marche_bcm_updated_at();

-- ============================================================================
-- CONTRAINTES D'INTÉGRITÉ SUPPLÉMENTAIRES
-- ============================================================================

-- Vérifier que la somme des quantités affectées ne dépasse pas la quantité globale
CREATE OR REPLACE FUNCTION check_lot_article_benef_quantities()
RETURNS TRIGGER AS $$
BEGIN
    -- Vérifier que la quantité affectée ne dépasse pas la quantité globale du lot
    IF NEW.qte_affectee > (
        SELECT la.qte_globale
        FROM lot_article la
        WHERE la.id_lot_article = NEW.id_lot_article
    ) THEN
        RAISE EXCEPTION 'La quantité affectée (%) dépasse la quantité globale du lot', NEW.qte_affectee;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_check_lot_article_benef_quantities ON lot_article_benef;
CREATE TRIGGER trigger_check_lot_article_benef_quantities
    BEFORE INSERT OR UPDATE ON lot_article_benef
    FOR EACH ROW
    EXECUTE FUNCTION check_lot_article_benef_quantities();

-- ============================================================================
-- VUES POUR FACILITER LES REQUÊTES
-- ============================================================================

-- Vue pour voir les allocations complètes par lot
CREATE OR REPLACE VIEW vue_lot_allocations AS
SELECT
    mu.reference as marche_reference,
    mu.type_achat,
    l.nom_lot,
    l.ref_lot,
    a.codart,
    a.designation as article_designation,
    la.qte_globale,
    b.beneficiaire,
    lab.qte_affectee,
    (lab.qte_affectee / la.qte_globale * 100) as pourcentage_allocation
FROM marche_unified mu
JOIN lot l ON l.id_marche = mu.id
JOIN lot_article la ON la.id_lot = l.id_lot
JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
JOIN article a ON a.codart = amb.codart
JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire
ORDER BY mu.reference, l.nom_lot, a.codart, b.beneficiaire;

-- Vue pour le suivi des commandes par lot et bénéficiaire
CREATE OR REPLACE VIEW vue_commandes_lot_benef AS
SELECT
    c.numcommande,
    c.reference,
    c.datcommande,
    mu.reference as marche_reference,
    l.nom_lot,
    b.beneficiaire,
    COUNT(ac.codart) as nb_articles,
    SUM(ac.quantite) as quantite_totale,
    c.observation
FROM commande c
LEFT JOIN marche_unified mu ON mu.id = c.id_marche
LEFT JOIN lot l ON l.id_lot = c.id_lot
LEFT JOIN beneficiaire b ON b.codbeni = c.id_beneficiaire
LEFT JOIN artcommande ac ON ac.numcommande = c.numcommande
GROUP BY c.numcommande, c.reference, c.datcommande, mu.reference, l.nom_lot, b.beneficiaire, c.observation
ORDER BY c.datcommande DESC;

-- ============================================================================
-- COMMENTAIRES SUR LA STRUCTURE
-- ============================================================================

/*
Cette structure permet de :

1. **Gérer tous types d'achats** (MARCHE, BCM, AVENANT) dans une table unifiée
2. **Répartir les achats par lots géographiques** (Bizerte, Sousse, etc.)
3. **Allouer les articles aux bénéficiaires** dans chaque lot
4. **Créer des commandes spécifiques** par lot + bénéficiaire
5. **Suivre les réceptions** par lot + bénéficiaire
6. **Maintenir l'intégrité des données** avec des contraintes et triggers

Le flux typique :
1. Créer un marché (marche_unified)
2. Ajouter les articles (article_marche_bcm)
3. Créer les lots (lot)
4. Répartir les articles dans les lots (lot_article)
5. Allouer aux bénéficiaires (lot_article_benef)
6. Créer des commandes par lot/bénéficiaire (commande)
7. Enregistrer les réceptions (reception + ligne_reception)
*/