-- Migration: Ajouter colonne montant à la table marche
-- Date: 2025-11-21
-- Description: Ajoute la colonne montant pour stocker le montant total du marché

-- Vérifier si la colonne existe déjà
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'marche' 
        AND column_name = 'montant'
    ) THEN
        -- Ajouter la colonne
        ALTER TABLE marche 
        ADD COLUMN montant NUMERIC(15, 2) DEFAULT 0;
        
        -- Ajouter un commentaire
        COMMENT ON COLUMN marche.montant IS 'Montant total du marché en euros';
        
        RAISE NOTICE 'Colonne montant ajoutée à la table marche';
    ELSE
        RAISE NOTICE 'Colonne montant existe déjà dans la table marche';
    END IF;
END $$;

-- Vérifier le résultat
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'marche' AND column_name = 'montant';
