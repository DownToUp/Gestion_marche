-- Add codfam column to marche table (referencing famille table)
-- IMPORTANT: codfam in famille table is INTEGER, so we use INTEGER here too
ALTER TABLE marche ADD COLUMN IF NOT EXISTS codfam INTEGER REFERENCES famille(codfam);

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_marche_famille ON marche(codfam);

-- Verify column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'marche' AND column_name = 'codfam';

-- Note: Changed from VARCHAR(50) to INTEGER to match famille.codfam type
