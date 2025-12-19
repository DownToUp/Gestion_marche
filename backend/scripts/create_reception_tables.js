const pool = require('../config/db');

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('Starting migration for Reception tables...');
        await client.query('BEGIN');

        // 1. Create reception table
        console.log('Creating reception table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS reception (
        id SERIAL PRIMARY KEY,
        id_commande INTEGER REFERENCES commande(numcommande) ON DELETE CASCADE,
        date_reception DATE DEFAULT CURRENT_DATE,
        reference_bl VARCHAR(255),
        date_bl DATE,
        reference_pv VARCHAR(255), 
        observation TEXT,
        date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // 2. Create ligne_reception table
        console.log('Creating ligne_reception table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS ligne_reception (
        id SERIAL PRIMARY KEY,
        id_reception INTEGER REFERENCES reception(id) ON DELETE CASCADE,
        codart VARCHAR(50), -- Link loosely or FK to article
        quantite DECIMAL(15,2) DEFAULT 0,
        prix_unitaire DECIMAL(15,2) DEFAULT 0 -- Snapshot of price at reception usually, or from market
      );
    `);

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
