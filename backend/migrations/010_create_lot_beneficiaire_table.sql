-- Migration 010: Create lot_beneficiaire table for lot-level beneficiary allocations
-- Date: 2025-12-19
-- Description: Add lot-level beneficiary allocations with quantity and amount constraints

-- Create lot_beneficiaire table for lot-level beneficiary allocations
CREATE TABLE IF NOT EXISTS lot_beneficiaire (
    id_lot_beneficiaire SERIAL PRIMARY KEY,
    id_lot INTEGER NOT NULL REFERENCES lot(id_lot) ON DELETE CASCADE,
    id_beneficiaire INTEGER NOT NULL REFERENCES beneficiaire(codbeni),
    quantite_totale NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (quantite_totale >= 0),
    montant_total NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (montant_total >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(id_lot, id_beneficiaire)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_lot_beneficiaire_id_lot ON lot_beneficiaire(id_lot);
CREATE INDEX IF NOT EXISTS idx_lot_beneficiaire_id_beneficiaire ON lot_beneficiaire(id_beneficiaire);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_lot_beneficiaire_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_lot_beneficiaire_updated_at ON lot_beneficiaire;
CREATE TRIGGER trigger_update_lot_beneficiaire_updated_at
    BEFORE UPDATE ON lot_beneficiaire
    FOR EACH ROW
    EXECUTE FUNCTION update_lot_beneficiaire_updated_at();

-- Validation function to check that article-level allocations don't exceed lot-level allocations
CREATE OR REPLACE FUNCTION check_lot_beneficiaire_allocations()
RETURNS TRIGGER AS $$
DECLARE
    lot_benef RECORD;
    total_qte_allocated NUMERIC(12,2) := 0;
    total_montant_allocated NUMERIC(15,2) := 0;
BEGIN
    -- Get the lot-level allocation for this beneficiary
    SELECT quantite_totale, montant_total INTO lot_benef
    FROM lot_beneficiaire
    WHERE id_lot = (
        SELECT la.id_lot
        FROM lot_article la
        WHERE la.id_lot_article = COALESCE(NEW.id_lot_article, OLD.id_lot_article)
    )
    AND id_beneficiaire = COALESCE(NEW.id_beneficiaire, OLD.id_beneficiaire);

    -- If no lot-level allocation exists, allow the operation
    IF lot_benef IS NULL THEN
        RETURN COALESCE(NEW, OLD);
    END IF;

    -- Calculate total allocated at article level for this beneficiary in this lot
    SELECT
        COALESCE(SUM(lab.qte_affectee), 0),
        COALESCE(SUM(lab.qte_affectee * amb.prix), 0)
    INTO total_qte_allocated, total_montant_allocated
    FROM lot_article_benef lab
    JOIN lot_article la ON la.id_lot_article = lab.id_lot_article
    JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
    WHERE la.id_lot = lot_benef.id_lot
    AND lab.id_beneficiaire = lot_benef.id_beneficiaire;

    -- Check quantity constraint
    IF total_qte_allocated > lot_benef.quantite_totale THEN
        RAISE EXCEPTION 'La quantité totale allouée aux articles (%) dépasse la quantité totale du lot pour ce bénéficiaire (%)',
                        total_qte_allocated, lot_benef.quantite_totale;
    END IF;

    -- Check amount constraint
    IF total_montant_allocated > lot_benef.montant_total THEN
        RAISE EXCEPTION 'Le montant total alloué aux articles (%) dépasse le montant total du lot pour ce bénéficiaire (%)',
                        total_montant_allocated, lot_benef.montant_total;
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger on lot_article_benef to enforce constraints
DROP TRIGGER IF EXISTS trigger_check_lot_beneficiaire_allocations ON lot_article_benef;
CREATE TRIGGER trigger_check_lot_beneficiaire_allocations
    AFTER INSERT OR UPDATE OR DELETE ON lot_article_benef
    FOR EACH ROW
    EXECUTE FUNCTION check_lot_beneficiaire_allocations();

-- Add comments
COMMENT ON TABLE lot_beneficiaire IS 'Allocations de bénéficiaires au niveau des lots (quantités et montants totaux)';
COMMENT ON COLUMN lot_beneficiaire.quantite_totale IS 'Quantité totale allouée au bénéficiaire pour ce lot';
COMMENT ON COLUMN lot_beneficiaire.montant_total IS 'Montant total alloué au bénéficiaire pour ce lot';