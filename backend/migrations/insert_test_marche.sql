-- Script pour insérer une ligne de test dans marche_unified

INSERT INTO marche_unified (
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
) VALUES (
    'REF-TEST-001',           -- reference
    'MARCHE',                 -- type_achat
    'Marché de test',         -- objet
    CURRENT_DATE,             -- date_marche
    CURRENT_DATE + 365,       -- date_expiration_marche
    'Fournisseur Test',       -- fournisseur
    'Objet détaillé du test', -- objet_de_marche
    'Informatique',           -- code_famille
    10000.00,                 -- montant
    'en_cours'                -- etat_de_marche
);
