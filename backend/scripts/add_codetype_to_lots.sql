-- Ajoute la colonne codetype à la table lots si elle n'existe pas déjà
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='lots' AND column_name='codetype'
    ) THEN
        ALTER TABLE lots ADD COLUMN codetype VARCHAR(50);
    END IF;
END$$;