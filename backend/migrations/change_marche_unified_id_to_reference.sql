-- Migration: Change marche_unified.id to VARCHAR and set it equal to reference
-- Date: 2025-12-19

BEGIN;

-- Step 1: Drop dependent views
DROP VIEW IF EXISTS vue_suivi_quantitatif_lot_benef CASCADE;
DROP VIEW IF EXISTS vue_suivi_monetaire_lot CASCADE;
DROP VIEW IF EXISTS vue_suivi_monetaire_beneficiaire CASCADE;
DROP VIEW IF EXISTS vue_suivi_global_marche CASCADE;

-- Step 2: Add a temporary column to hold the reference values
ALTER TABLE marche_unified ADD COLUMN temp_id VARCHAR(150);

-- Step 3: Update the temp_id with reference values (for existing data, if any)
UPDATE marche_unified SET temp_id = reference;

-- Step 4: Drop foreign key constraints that reference marche_unified(id)
ALTER TABLE commande DROP CONSTRAINT IF EXISTS commande_id_marche_fkey;

-- Step 5: Change foreign key column types to VARCHAR
ALTER TABLE commande ALTER COLUMN id_marche TYPE VARCHAR(150);

-- Step 6: Drop the old id column
ALTER TABLE marche_unified DROP COLUMN id CASCADE;

-- Step 7: Rename temp_id to id and make it primary key
ALTER TABLE marche_unified RENAME COLUMN temp_id TO id;
ALTER TABLE marche_unified ADD CONSTRAINT marche_unified_pkey PRIMARY KEY (id);

-- Step 8: Recreate foreign key constraints with VARCHAR references
ALTER TABLE commande ADD CONSTRAINT commande_id_marche_fkey
    FOREIGN KEY (id_marche) REFERENCES marche_unified(id);

COMMIT;