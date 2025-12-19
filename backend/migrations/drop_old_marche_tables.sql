-- Script pour supprimer les anciennes tables marche et document_marche
-- ATTENTION : Ceci supprime définitivement les données des anciennes tables.

BEGIN;

-- Supprimer document_marche
DROP TABLE IF EXISTS document_marche CASCADE;

-- Supprimer marche
DROP TABLE IF EXISTS marche CASCADE;

COMMIT;
