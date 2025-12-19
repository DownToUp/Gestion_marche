-- Migration: Créer table ligne_article_beneficiaire
-- Description: Table pour gérer la répartition des articles de marché entre bénéficiaires
-- Date: 2025-11-25

-- Créer la table de liaison article-bénéficiaire
CREATE TABLE IF NOT EXISTS ligne_article_beneficiaire (
  id_ligne_benef SERIAL PRIMARY KEY,
  id_ligne INTEGER NOT NULL REFERENCES ligne_article_marche(id_ligne) ON DELETE CASCADE,
  id_benef INTEGER NOT NULL REFERENCES beneficiaire(codbeni) ON DELETE CASCADE,
  quantite_benef DECIMAL(10,2) NOT NULL CHECK (quantite_benef > 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_ligne, id_benef)
);

-- Index pour améliorer les performances
CREATE INDEX idx_ligne_article_benef_id_ligne ON ligne_article_beneficiaire(id_ligne);
CREATE INDEX idx_ligne_article_benef_id_benef ON ligne_article_beneficiaire(id_benef);

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_ligne_article_beneficiaire_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_ligne_article_beneficiaire_updated_at
  BEFORE UPDATE ON ligne_article_beneficiaire
  FOR EACH ROW
  EXECUTE FUNCTION update_ligne_article_beneficiaire_updated_at();

-- Fonction pour vérifier que la somme des quantités ne dépasse pas le total
CREATE OR REPLACE FUNCTION check_beneficiaire_quantite_total()
RETURNS TRIGGER AS $$
DECLARE
  total_ligne DECIMAL(10,2);
  sum_benef DECIMAL(10,2);
BEGIN
  -- Récupérer la quantité totale de la ligne
  SELECT quantite INTO total_ligne
  FROM ligne_article_marche
  WHERE id_ligne = NEW.id_ligne;

  -- Calculer la somme des quantités assignées aux bénéficiaires
  SELECT COALESCE(SUM(quantite_benef), 0) INTO sum_benef
  FROM ligne_article_beneficiaire
  WHERE id_ligne = NEW.id_ligne
    AND (TG_OP = 'INSERT' OR id_ligne_benef != NEW.id_ligne_benef);

  -- Ajouter la nouvelle quantité
  sum_benef := sum_benef + NEW.quantite_benef;

  -- Vérifier que la somme ne dépasse pas le total
  IF sum_benef > total_ligne THEN
    RAISE EXCEPTION 'La somme des quantités assignées (%) dépasse la quantité totale disponible (%)', sum_benef, total_ligne;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_beneficiaire_quantite
  BEFORE INSERT OR UPDATE ON ligne_article_beneficiaire
  FOR EACH ROW
  EXECUTE FUNCTION check_beneficiaire_quantite_total();

-- Commentaires pour documentation
COMMENT ON TABLE ligne_article_beneficiaire IS 'Répartition des articles de marché entre bénéficiaires';
COMMENT ON COLUMN ligne_article_beneficiaire.id_ligne_benef IS 'Identifiant unique de la répartition';
COMMENT ON COLUMN ligne_article_beneficiaire.id_ligne IS 'Référence à la ligne article du marché';
COMMENT ON COLUMN ligne_article_beneficiaire.id_benef IS 'Référence au bénéficiaire';
COMMENT ON COLUMN ligne_article_beneficiaire.quantite_benef IS 'Quantité assignée à ce bénéficiaire';
