-- Migration: Adapter table reception pour lot et bénéficiaire
-- Description: Ajouter id_lot et id_beneficiaire à la table reception
-- Date: 2025-12-06

BEGIN;

-- Vérifier si la table reception existe, sinon la créer
CREATE TABLE IF NOT EXISTS reception (
    id SERIAL PRIMARY KEY,
    id_commande INTEGER REFERENCES commande(numcommande) ON DELETE CASCADE,
    date_reception DATE DEFAULT CURRENT_DATE,
    reference_bl VARCHAR(255),
    date_bl DATE,
    reference_pv VARCHAR(255),
    observation TEXT,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ajouter colonnes lot et bénéficiaire si n'existent pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'reception' AND column_name = 'id_lot'
    ) THEN
        ALTER TABLE reception ADD COLUMN id_lot INTEGER REFERENCES lot(id_lot) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_reception_id_lot ON reception(id_lot);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'reception' AND column_name = 'id_beneficiaire'
    ) THEN
        ALTER TABLE reception ADD COLUMN id_beneficiaire INTEGER REFERENCES beneficiaire(codbeni) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_reception_id_beneficiaire ON reception(id_beneficiaire);
    END IF;
END $$;

-- Créer table ligne_reception si n'existe pas
CREATE TABLE IF NOT EXISTS ligne_reception (
    id SERIAL PRIMARY KEY,
    id_reception INTEGER REFERENCES reception(id) ON DELETE CASCADE,
    codart VARCHAR(50) REFERENCES article(codart),
    quantite DECIMAL(15,2) DEFAULT 0,
    prix_unitaire DECIMAL(15,2) DEFAULT 0,
    id_lot_article_benef INTEGER REFERENCES lot_article_benef(id_lot_article_benef) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_ligne_reception_id_reception ON ligne_reception(id_reception);
CREATE INDEX IF NOT EXISTS idx_ligne_reception_codart ON ligne_reception(codart);

COMMIT;

