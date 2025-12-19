-- Migration: Créer tables pour gestion articles et bénéficiaires de marché
-- Description: Tables manquantes pour gérer les articles d'un marché et leur répartition
-- Date: 2025-11-25

-- 1. Créer la table ligne_article_marche (articles d'un marché)
CREATE TABLE IF NOT EXISTS ligne_article_marche (
  id_ligne SERIAL PRIMARY KEY,
  id_marche INTEGER NOT NULL REFERENCES marche(id_marche) ON DELETE CASCADE,
  codart VARCHAR(20) NOT NULL REFERENCES article(codart) ON DELETE RESTRICT,
  quantite DECIMAL(10,2) NOT NULL CHECK (quantite > 0),
  prix_unitaire DECIMAL(15,3) NOT NULL CHECK (prix_unitaire >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_marche, codart)
);

-- 2. Créer la table ligne_article_beneficiaire (répartition par bénéficiaire)
CREATE TABLE IF NOT EXISTS ligne_article_beneficiaire (
  id_ligne_benef SERIAL PRIMARY KEY,
  id_ligne INTEGER NOT NULL REFERENCES ligne_article_marche(id_ligne) ON DELETE CASCADE,
  id_benef INTEGER NOT NULL REFERENCES beneficiaire(codbeni) ON DELETE CASCADE,
  quantite_benef DECIMAL(10,2) NOT NULL CHECK (quantite_benef > 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_ligne, id_benef)
);

--3. Index pour performance
CREATE INDEX IF NOT EXISTS idx_ligne_article_marche_id_marche ON ligne_article_marche(id_marche);
CREATE INDEX IF NOT EXISTS idx_ligne_article_marche_codart ON ligne_article_marche(codart);
CREATE INDEX IF NOT EXISTS idx_ligne_article_benef_id_ligne ON ligne_article_beneficiaire(id_ligne);
CREATE INDEX IF NOT EXISTS idx_ligne_article_benef_id_benef ON ligne_article_beneficiaire(id_benef);

-- 4. Trigger pour mettre à jour updated_at sur ligne_article_marche
CREATE OR REPLACE FUNCTION update_ligne_article_marche_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_ligne_article_marche_updated_at
  BEFORE UPDATE ON ligne_article_marche
  FOR EACH ROW
  EXECUTE FUNCTION update_ligne_article_marche_updated_at();

-- 5. Trigger pour mettre à jour updated_at sur ligne_article_beneficiaire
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

-- 6. Fonction pour vérifier que la somme des quantités bénéficiaires ne dépasse pas le total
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
COMMENT ON TABLE ligne_article_marche IS 'Articles associés à un marché avec quantités et prix';
COMMENT ON TABLE ligne_article_beneficiaire IS 'Répartition des articles de marché entre bénéficiaires';
