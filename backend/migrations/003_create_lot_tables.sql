CREATE TABLE IF NOT EXISTS lot (
  id_lot SERIAL PRIMARY KEY,
  id_marche INTEGER NOT NULL REFERENCES marche(id_marche) ON DELETE CASCADE,
  nom_lot VARCHAR(100) NOT NULL,
  prefixe VARCHAR(5) NOT NULL,
  ref_lot VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS lot_article (
  id_lot_article SERIAL PRIMARY KEY,
  id_lot INTEGER NOT NULL REFERENCES lot(id_lot) ON DELETE CASCADE,
  codart VARCHAR(20) NOT NULL REFERENCES article(codart),
  qte_globale NUMERIC(12,2) NOT NULL,
  prix_unitaire NUMERIC(14,4) NOT NULL
);

CREATE TABLE IF NOT EXISTS lot_article_benef (
  id_lot_article_benef SERIAL PRIMARY KEY,
  id_lot_article INTEGER NOT NULL REFERENCES lot_article(id_lot_article) ON DELETE CASCADE,
  id_beneficiaire INTEGER NOT NULL REFERENCES beneficiaire(codbeni),
  qte_affectee NUMERIC(12,2) NOT NULL
);
