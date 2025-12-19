-- Create lot_article table linking lot and article_marche_bcm
CREATE TABLE IF NOT EXISTS lot_article (
  id_lot_article SERIAL PRIMARY KEY,
  id_lot INTEGER NOT NULL REFERENCES lot(id_lot) ON DELETE CASCADE,
  id_m_bc INTEGER NOT NULL REFERENCES article_marche_bcm(id_m_bc) ON DELETE CASCADE,
  qte_globale NUMERIC(12,2) NOT NULL
);

-- Create lot_article_benef table for beneficiary allocation
CREATE TABLE IF NOT EXISTS lot_article_benef (
  id_lot_article_benef SERIAL PRIMARY KEY,
  id_lot_article INTEGER NOT NULL REFERENCES lot_article(id_lot_article) ON DELETE CASCADE,
  id_beneficiaire INTEGER NOT NULL REFERENCES beneficiaire(codbeni),
  qte_affectee NUMERIC(12,2) NOT NULL
);
