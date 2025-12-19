-- Migration: Adapter table commande pour lot et bénéficiaire
-- Description: Ajouter id_lot et id_beneficiaire à la table commande
-- Date: 2025-12-06

BEGIN;

-- Vérifier si les colonnes existent déjà
DO $$
BEGIN
    -- Ajouter id_lot si n'existe pas
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'commande' AND column_name = 'id_lot'
    ) THEN
        ALTER TABLE commande ADD COLUMN id_lot INTEGER REFERENCES lot(id_lot) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_commande_id_lot ON commande(id_lot);
    END IF;

    -- Ajouter id_beneficiaire si n'existe pas
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'commande' AND column_name = 'id_beneficiaire'
    ) THEN
        ALTER TABLE commande ADD COLUMN id_beneficiaire INTEGER REFERENCES beneficiaire(codbeni) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_commande_id_beneficiaire ON commande(id_beneficiaire);
    END IF;
END $$;

-- Adapter artcommande pour inclure id_lot_article_benef (optionnel - pour traçabilité)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'artcommande' AND column_name = 'id_lot_article_benef'
    ) THEN
        ALTER TABLE artcommande ADD COLUMN id_lot_article_benef INTEGER REFERENCES lot_article_benef(id_lot_article_benef) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_artcommande_id_lot_article_benef ON artcommande(id_lot_article_benef);
    END IF;
END $$;

COMMIT;

