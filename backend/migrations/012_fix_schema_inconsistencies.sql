-- Migration: Fix schema inconsistencies - Change foreign keys to VARCHAR to match marche_unified.id
-- Date: 2025-12-19

BEGIN;

-- Step 1: Drop dependent views and constraints
DROP VIEW IF EXISTS vue_lot_allocations CASCADE;
DROP VIEW IF EXISTS vue_commandes_lot_benef CASCADE;
DROP VIEW IF EXISTS vue_suivi_quantitatif_lot_benef CASCADE;
DROP VIEW IF EXISTS vue_suivi_monetaire_lot CASCADE;
DROP VIEW IF EXISTS vue_suivi_monetaire_beneficiaire CASCADE;
DROP VIEW IF EXISTS vue_suivi_global_marche CASCADE;

-- Step 2: Drop foreign key constraints that reference marche-related tables
DO $$
DECLARE
    constraint_record RECORD;
BEGIN
    -- Drop FK constraints on lot table
    FOR constraint_record IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'lot'::regclass
        AND contype = 'f'
        AND conname LIKE '%id_marche%'
    LOOP
        EXECUTE 'ALTER TABLE lot DROP CONSTRAINT ' || constraint_record.conname;
    END LOOP;

    -- Drop FK constraints on article_marche_bcm table
    FOR constraint_record IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'article_marche_bcm'::regclass
        AND contype = 'f'
        AND conname LIKE '%id_marche%'
    LOOP
        EXECUTE 'ALTER TABLE article_marche_bcm DROP CONSTRAINT ' || constraint_record.conname;
    END LOOP;
END $$;

-- Step 3: Change foreign key column types to VARCHAR
ALTER TABLE lot ALTER COLUMN id_marche TYPE VARCHAR(150);
ALTER TABLE article_marche_bcm ALTER COLUMN id_marche TYPE VARCHAR(150);

-- Step 4: Recreate foreign key constraints with VARCHAR references
ALTER TABLE lot ADD CONSTRAINT lot_id_marche_fkey
    FOREIGN KEY (id_marche) REFERENCES marche_unified(id);

ALTER TABLE article_marche_bcm ADD CONSTRAINT article_marche_bcm_id_marche_fkey
    FOREIGN KEY (id_marche) REFERENCES marche_unified(id);

-- Step 5: Recreate views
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

COMMIT;