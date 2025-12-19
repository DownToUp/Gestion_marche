-- Migration: Ajouter colonne quantite_commandee à la table art_document
-- Date: 2025-11-21
-- Description: Ajoute la colonne quantite_commandee pour suivre les quantités commandées

-- Vérifier si la colonne existe déjà
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'art_document' 
        AND column_name = 'quantite_commandee'
    ) THEN
        -- Ajouter la colonne
        ALTER TABLE art_document 
        ADD COLUMN quantite_commandee NUMERIC(10, 2) DEFAULT 0;
        
        -- Ajouter un commentaire
        COMMENT ON COLUMN art_document.quantite_commandee IS 'Quantité déjà commandée pour cet article dans ce marché';
        
        RAISE NOTICE 'Colonne quantite_commandee ajoutée à la table art_document';
    ELSE
        RAISE NOTICE 'Colonne quantite_commandee existe déjà dans la table art_document';
    END IF;
END $$;

-- Vérifier le résultat
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'art_document' AND column_name = 'quantite_commandee';
