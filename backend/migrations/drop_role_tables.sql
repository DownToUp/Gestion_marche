-- Migration to remove role-related tables and columns
-- This migration removes all role-based functionality

-- Drop the foreign key constraint first
ALTER TABLE utilisateur DROP CONSTRAINT IF EXISTS utilisateur_id_privilege_fkey;

-- Drop the id_privilege column from utilisateur table
ALTER TABLE utilisateur DROP COLUMN IF EXISTS id_privilege;

-- Drop the privilege table
DROP TABLE IF EXISTS privilege;

-- Add a comment to indicate role system has been removed
COMMENT ON TABLE utilisateur IS 'User table - role system removed, all users have equal access';