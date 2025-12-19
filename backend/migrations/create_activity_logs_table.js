const pool = require('../config/db');

async function createActivityLogsTable() {
    const client = await pool.connect();

    try {
        console.log('Creating activity_logs table...');

        await client.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES utilisateur(id_user) ON DELETE SET NULL,
        user_login VARCHAR(100),
        action_type VARCHAR(50) NOT NULL,
        entity_type VARCHAR(50),
        entity_id INTEGER,
        details TEXT,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        console.log('Creating indexes...');

        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
    `);

        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);
    `);

        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_activity_logs_action_type ON activity_logs(action_type);
    `);

        console.log('✓ Activity logs table created successfully');

    } catch (error) {
        console.error('Error creating activity_logs table:', error);
        throw error;
    } finally {
        client.release();
    }
}

// Run migration if called directly
if (require.main === module) {
    createActivityLogsTable()
        .then(() => {
            console.log('Migration completed');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Migration failed:', error);
            process.exit(1);
        });
}

module.exports = createActivityLogsTable;
