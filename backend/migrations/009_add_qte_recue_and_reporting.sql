-- Migration 009: Add qte_recue field to lot_article_benef and create reporting infrastructure
-- Date: 2025-12-19
-- Description: Add quantity received tracking and reporting views for lot-based allocations

-- Add qte_recue field to lot_article_benef table
ALTER TABLE lot_article_benef
ADD COLUMN qte_recue NUMERIC(12,2) DEFAULT 0 CHECK (qte_recue >= 0);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_lot_article_benef_qte_recue ON lot_article_benef(qte_recue);

-- Create trigger function to update qte_recue when receptions are recorded
CREATE OR REPLACE FUNCTION update_lot_article_benef_qte_recue()
RETURNS TRIGGER AS $$
BEGIN
    -- Only process INSERT or UPDATE operations
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        -- Update qte_recue in lot_article_benef based on sum of received quantities
        UPDATE lot_article_benef
        SET qte_recue = COALESCE((
            SELECT SUM(lr.quantite)
            FROM ligne_reception lr
            WHERE lr.id_lot_article_benef = lot_article_benef.id_lot_article_benef
        ), 0)
        WHERE id_lot_article_benef = COALESCE(NEW.id_lot_article_benef, OLD.id_lot_article_benef);
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger on ligne_reception table
DROP TRIGGER IF EXISTS trigger_update_lot_article_benef_qte_recue ON ligne_reception;
CREATE TRIGGER trigger_update_lot_article_benef_qte_recue
    AFTER INSERT OR UPDATE OR DELETE ON ligne_reception
    FOR EACH ROW
    EXECUTE FUNCTION update_lot_article_benef_qte_recue();

-- Create reporting views for quantitative and monetary follow-up

-- View for quantitative follow-up by lot and beneficiary
CREATE OR REPLACE VIEW vue_suivi_quantitatif_lot_benef AS
SELECT
    mu.reference as marche_reference,
    mu.type_achat,
    mu.objet as marche_objet,
    l.numero_lot,
    l.designation as nom_lot,
    l.localisation as ref_lot,
    b.beneficiaire,
    a.codart,
    a.designation as article_designation,
    amb.prix as prix_unitaire,
    lab.qte_affectee,
    lab.qte_recue,
    (lab.qte_affectee - lab.qte_recue) as qte_restant_livrer,
    CASE
        WHEN lab.qte_affectee > 0 THEN ROUND((lab.qte_recue / lab.qte_affectee * 100), 2)
        ELSE 0
    END as taux_livraison_pct,
    (lab.qte_recue * amb.prix) as montant_livre,
    (lab.qte_affectee * amb.prix) as montant_prevu,
    ((lab.qte_affectee - lab.qte_recue) * amb.prix) as montant_restant
FROM marche_unified mu
JOIN lot l ON l.id_marche = mu.id
JOIN lot_article la ON la.id_lot = l.id_lot
JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
JOIN article a ON a.codart = amb.codart
JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire
ORDER BY mu.reference, l.numero_lot, b.beneficiaire, a.codart;

-- View for monetary follow-up by lot
CREATE OR REPLACE VIEW vue_suivi_monetaire_lot AS
SELECT
    mu.reference as marche_reference,
    mu.type_achat,
    mu.objet as marche_objet,
    l.numero_lot,
    l.designation as nom_lot,
    l.localisation as ref_lot,
    SUM(lab.qte_affectee) as qte_totale_affectee,
    SUM(lab.qte_recue) as qte_totale_recue,
    SUM(lab.qte_affectee - lab.qte_recue) as qte_totale_restant,
    SUM(lab.qte_affectee * amb.prix) as montant_total_prevu,
    SUM(lab.qte_recue * amb.prix) as montant_total_livre,
    SUM((lab.qte_affectee - lab.qte_recue) * amb.prix) as montant_total_restant,
    CASE
        WHEN SUM(lab.qte_affectee) > 0 THEN ROUND((SUM(lab.qte_recue) / SUM(lab.qte_affectee) * 100), 2)
        ELSE 0
    END as taux_livraison_global_pct
FROM marche_unified mu
JOIN lot l ON l.id_marche = mu.id
JOIN lot_article la ON la.id_lot = l.id_lot
JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
GROUP BY mu.id, mu.reference, mu.type_achat, mu.objet, l.id_lot, l.numero_lot, l.designation, l.localisation
ORDER BY mu.reference, l.numero_lot;

-- View for monetary follow-up by beneficiary
CREATE OR REPLACE VIEW vue_suivi_monetaire_beneficiaire AS
SELECT
    mu.reference as marche_reference,
    mu.type_achat,
    mu.objet as marche_objet,
    b.beneficiaire,
    COUNT(DISTINCT l.id_lot) as nombre_lots,
    SUM(lab.qte_affectee) as qte_totale_affectee,
    SUM(lab.qte_recue) as qte_totale_recue,
    SUM(lab.qte_affectee - lab.qte_recue) as qte_totale_restant,
    SUM(lab.qte_affectee * amb.prix) as montant_total_prevu,
    SUM(lab.qte_recue * amb.prix) as montant_total_livre,
    SUM((lab.qte_affectee - lab.qte_recue) * amb.prix) as montant_total_restant,
    CASE
        WHEN SUM(lab.qte_affectee) > 0 THEN ROUND((SUM(lab.qte_recue) / SUM(lab.qte_affectee) * 100), 2)
        ELSE 0
    END as taux_livraison_global_pct
FROM marche_unified mu
JOIN lot l ON l.id_marche = mu.id
JOIN lot_article la ON la.id_lot = l.id_lot
JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire
GROUP BY mu.id, mu.reference, mu.type_achat, mu.objet, b.codbeni, b.beneficiaire
ORDER BY mu.reference, b.beneficiaire;

-- View for overall project follow-up
CREATE OR REPLACE VIEW vue_suivi_global_marche AS
SELECT
    mu.reference as marche_reference,
    mu.type_achat,
    mu.objet as marche_objet,
    mu.date_marche,
    mu.montant as montant_marche,
    COUNT(DISTINCT l.id_lot) as nombre_lots,
    COUNT(DISTINCT b.codbeni) as nombre_beneficiaires,
    COUNT(DISTINCT a.codart) as nombre_articles,
    SUM(lab.qte_affectee) as qte_totale_affectee,
    SUM(lab.qte_recue) as qte_totale_recue,
    SUM(lab.qte_affectee - lab.qte_recue) as qte_totale_restant,
    SUM(lab.qte_affectee * amb.prix) as montant_total_prevu,
    SUM(lab.qte_recue * amb.prix) as montant_total_livre,
    SUM((lab.qte_affectee - lab.qte_recue) * amb.prix) as montant_total_restant,
    CASE
        WHEN SUM(lab.qte_affectee) > 0 THEN ROUND((SUM(lab.qte_recue) / SUM(lab.qte_affectee) * 100), 2)
        ELSE 0
    END as taux_livraison_global_pct,
    CASE
        WHEN mu.montant > 0 THEN ROUND((SUM(lab.qte_recue * amb.prix) / mu.montant * 100), 2)
        ELSE 0
    END as taux_realisation_marche_pct
FROM marche_unified mu
LEFT JOIN lot l ON l.id_marche = mu.id
LEFT JOIN lot_article la ON la.id_lot = l.id_lot
LEFT JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
LEFT JOIN article a ON a.codart = amb.codart
LEFT JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
LEFT JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire
GROUP BY mu.id, mu.reference, mu.type_achat, mu.objet, mu.date_marche, mu.montant
ORDER BY mu.date_marche DESC, mu.reference;

-- Add comments for documentation
COMMENT ON COLUMN lot_article_benef.qte_recue IS 'Quantité reçue pour cet article/bénéficiaire/lot via les réceptions';
COMMENT ON VIEW vue_suivi_quantitatif_lot_benef IS 'Suivi quantitatif détaillé par lot et bénéficiaire';
COMMENT ON VIEW vue_suivi_monetaire_lot IS 'Suivi monétaire par lot';
COMMENT ON VIEW vue_suivi_monetaire_beneficiaire IS 'Suivi monétaire par bénéficiaire';
COMMENT ON VIEW vue_suivi_global_marche IS 'Suivi global des marchés avec taux de réalisation';