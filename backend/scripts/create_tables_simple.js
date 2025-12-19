const pool = require('../config/db');

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('Starting migration...');
        // 1. Create marche_details if not exists
        try {
            await client.query(`
        CREATE TABLE IF NOT EXISTS marche_details (
            id_marche_detail SERIAL PRIMARY KEY,
            id_marche INTEGER,
            titre_marche VARCHAR(255),
            codfour VARCHAR(50),
            codart VARCHAR(50),
            codbeni VARCHAR(50),
            nom_beneficiaire VARCHAR(255),
            qte_demandee DECIMAL(15,2) DEFAULT 0,
            prix_unitaire DECIMAL(15,2) DEFAULT 0,
            qte_recue DECIMAL(15,2) DEFAULT 0,
            date_maj TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        `);
            console.log('Table marche_details CREATED or EXISTS.');
        } catch (err) {
            console.error('Error creating marche_details:', err.message);
        }

        // 2. Create marche_beneficiaires link table
        try {
            await client.query(`
        CREATE TABLE IF NOT EXISTS marche_beneficiaires (
            id SERIAL PRIMARY KEY,
            id_marche INTEGER,
            codbeni VARCHAR(50),
            UNIQUE(id_marche, codbeni)
        );
        `);
            console.log('Table marche_beneficiaires CREATED or EXISTS.');
        } catch (err) {
            console.error('Error creating marche_beneficiaires:', err.message);
        }

        console.log('Migration finished.');
    } catch (e) {
        console.error('Migration FATAL:', e);
    } finally {
        client.release();
        process.exit();
    }
}

runMigration();
