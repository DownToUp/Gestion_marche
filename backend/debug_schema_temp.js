const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

async function inspect() {
    try {
        console.log("--- BENEFICIAIRE ---");
        const resBen = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'beneficiaire'");
        console.log(resBen.rows);

        console.log("--- LOT ---");
        const resLot = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'lot'");
        console.log(resLot.rows);
    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

inspect();
