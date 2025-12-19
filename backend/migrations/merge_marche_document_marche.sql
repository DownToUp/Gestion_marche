-- Migration : Fusionner les tables `marche` et `document_marche` en une table unifiée
-- Date : 2025-12-04

BEGIN;

-- 1. Créer la table unifiée
-- Note: We drop it first to ensure we can recreate it with the right data if it exists
DROP TABLE IF EXISTS marche_unified;

CREATE TABLE marche_unified (
    id                SERIAL PRIMARY KEY,
    reference         VARCHAR(100) NOT NULL,
    type_achat        VARCHAR(50)  NOT NULL,
    objet             VARCHAR(255) NOT NULL,
    date_marche       DATE NOT NULL,
    date_expiration_marche   DATE,
    fournisseur       VARCHAR(255),
    objet_de_marche   VARCHAR(255),
    code_famille      VARCHAR(50),
    montant           NUMERIC(15,2) NOT NULL CHECK (montant >= 0),
    etat_de_marche    VARCHAR(50) NOT NULL
);

-- 2. Insérer les données depuis les tables existantes
INSERT INTO marche_unified (
    id,
    reference,
    type_achat,
    objet,
    date_marche,
    date_expiration_marche,
    fournisseur,
    objet_de_marche,
    code_famille,
    montant,
    etat_de_marche
)
SELECT
    m.id_marche,
    m.reference,
    m.type_doc,                -- Map 'type_doc' to 'type_achat'
    m.objet,
    m.date_doc,                -- Map 'date_doc' to 'date_marche'
    m.date_expiration,         -- Map 'date_expiration' from marche
    f.designation,             -- Map 'designation' from fournisseur
    dm.objet,                  -- Map 'objet' from document_marche to 'objet_de_marche'
    fam.famille,               -- Map 'famille' name to 'code_famille'
    m.montant,                 -- Map 'montant' from marche
    m.etat
FROM marche m
LEFT JOIN document_marche dm ON m.id_marche = dm.marche_ref
LEFT JOIN fournisseur f ON m.codfour = f.codfour
LEFT JOIN famille fam ON m.codfam = fam.codfam;

COMMIT;
