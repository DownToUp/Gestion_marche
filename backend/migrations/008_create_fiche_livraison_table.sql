-- Migration: Créer table fiche_livraison
-- Description: Table pour stocker les fiches de livraison générées
-- Date: 2025-12-06

BEGIN;

CREATE TABLE IF NOT EXISTS fiche_livraison (
    id_fiche SERIAL PRIMARY KEY,
    id_reception INTEGER NOT NULL REFERENCES reception(id) ON DELETE CASCADE,
    id_commande INTEGER NOT NULL REFERENCES commande(numcommande) ON DELETE CASCADE,
    id_lot INTEGER REFERENCES lot(id_lot) ON DELETE SET NULL,
    id_beneficiaire INTEGER REFERENCES beneficiaire(codbeni) ON DELETE SET NULL,
    num_fiche VARCHAR(100) UNIQUE NOT NULL,
    date_generation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    pdf_path VARCHAR(500), -- Chemin vers le fichier PDF généré
    montant_total NUMERIC(15,2) DEFAULT 0,
    observation TEXT,
    created_by_user_id INTEGER -- Optionnel: pour traçabilité
);

CREATE INDEX IF NOT EXISTS idx_fiche_livraison_id_reception ON fiche_livraison(id_reception);
CREATE INDEX IF NOT EXISTS idx_fiche_livraison_id_commande ON fiche_livraison(id_commande);
CREATE INDEX IF NOT EXISTS idx_fiche_livraison_num_fiche ON fiche_livraison(num_fiche);

COMMIT;

