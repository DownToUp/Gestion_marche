-- Add avatar_url column to utilisateur table
ALTER TABLE utilisateur ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(255);

-- Verify column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'utilisateur' AND column_name = 'avatar_url';
