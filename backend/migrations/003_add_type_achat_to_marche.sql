-- Migration: Ajouter le type d'achat (MARCHE ou BCM) à la table marche
-- Date: 2025-11-26

-- Ajouter la colonne type_achat pour distinguer Marchés et BCM
ALTER TABLE marche ADD COLUMN IF NOT EXISTS type_achat VARCHAR(20) DEFAULT 'MARCHE';

-- Ajouter une contrainte CHECK pour valider les valeurs
ALTER TABLE marche ADD CONSTRAINT check_type_achat 
    CHECK (type_achat IN ('MARCHE', 'BCM'));

-- Ajouter la date du marché si elle n'existe pas
ALTER TABLE marche ADD COLUMN IF NOT EXISTS date_marche DATE;

-- Ajouter l'état du marché si il n'existe pas
ALTER TABLE marche ADD COLUMN IF NOT EXISTS etat VARCHAR(50) DEFAULT 'en_cours';

-- Ajouter observation si elle n'existe pas
ALTER TABLE marche ADD COLUMN IF NOT EXISTS observation TEXT;

-- Créer un index sur type_achat pour les requêtes filtrées
CREATE INDEX IF NOT EXISTS idx_marche_type_achat ON marche(type_achat);

-- Commentaires pour documentation
COMMENT ON COLUMN marche.type_achat IS 'Type d''achat: MARCHE pour les marchés publics, BCM pour les Bons de Commande Marché';