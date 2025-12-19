-- Migration: Ajouter montant_total et status à la table commande
-- Description: Pour le suivi monétaire et le cycle de vie des commandes
-- Date: 2025-12-19

BEGIN;

-- Ajouter montant_total si n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'commande' AND column_name = 'montant_total'
    ) THEN
        ALTER TABLE commande ADD COLUMN montant_total NUMERIC(14,2) DEFAULT 0;
        CREATE INDEX IF NOT EXISTS idx_commande_montant_total ON commande(montant_total);
    END IF;
END $$;

-- Ajouter status si n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'commande' AND column_name = 'status'
    ) THEN
        ALTER TABLE commande ADD COLUMN status VARCHAR(50) DEFAULT 'en_cours' CHECK (status IN ('en_cours', 'livre', 'annule'));
        CREATE INDEX IF NOT EXISTS idx_commande_status ON commande(status);
    END IF;
END $$;

COMMIT;