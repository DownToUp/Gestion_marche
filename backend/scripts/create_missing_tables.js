const pool = require('../config/db');

async function runMigration() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Create marche_details if not exists
        console.log('Creating marche_details table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS marche_details (
        id_marche_detail SERIAL PRIMARY KEY,
        id_marche INTEGER REFERENCES marche_unified(id) ON DELETE CASCADE,
        titre_marche VARCHAR(255),
        codfour VARCHAR(50),
        codart VARCHAR(50) REFERENCES article(codart),
        codbeni VARCHAR(50),
        nom_beneficiaire VARCHAR(255),
        qte_demandee DECIMAL(15,2) DEFAULT 0,
        prix_unitaire DECIMAL(15,2) DEFAULT 0,
        qte_recue DECIMAL(15,2) DEFAULT 0,
        date_maj TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // 2. Create marche_beneficiaires link table
        console.log('Creating marche_beneficiaires table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS marche_beneficiaires (
        id SERIAL PRIMARY KEY,
        id_marche INTEGER REFERENCES marche_unified(id) ON DELETE CASCADE,
        codbeni VARCHAR(50) REFERENCES beneficiaire(codbeni) ON DELETE CASCADE,
        UNIQUE(id_marche, codbeni)
      );
    `);

        // 3. Make codbeni nullable in marche_details just in case it was created strict before (if re-running)
        await client.query(`ALTER TABLE marche_details ALTER COLUMN codbeni DROP NOT NULL;`);
        await client.query(`ALTER TABLE marche_details ALTER COLUMN nom_beneficiaire DROP NOT NULL;`);

        // 4. Ensure codfour in marche_details is loose or linked? 
        // The controller uses it as a string copy or FK. The create script uses VARCHAR(50).
        // Let's keep it simple.

        await client.query('COMMIT');
        console.log('Migration successful');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', e);
    } finally {
        client.release();
        process.exit();
    }
}

runMigration();
