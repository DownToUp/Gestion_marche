-- Migration: Créer la table article_marche_bcm
-- Description: Table pour stocker les articles liés aux achats (MARCHE, BCM, AVENANT)
-- Date: 2025-12-06

BEGIN;

-- Créer la table article_marche_bcm si elle n'existe pas
CREATE TABLE IF NOT EXISTS article_marche_bcm (
    id_m_bc SERIAL PRIMARY KEY,
    id_marche INTEGER NOT NULL REFERENCES marche_unified(id) ON DELETE CASCADE,
    codart VARCHAR(50) NOT NULL REFERENCES article(codart) ON DELETE RESTRICT,
    prix NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (prix >= 0),
    unite VARCHAR(50),
    quantite_totale NUMERIC(12,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(id_marche, codart) -- Un article ne peut apparaître qu'une fois par achat
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_article_marche_bcm_id_marche ON article_marche_bcm(id_marche);
CREATE INDEX IF NOT EXISTS idx_article_marche_bcm_codart ON article_marche_bcm(codart);

-- Trigger pour mettre à jour updated_at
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

COMMIT;

