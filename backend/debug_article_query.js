const { Pool } = require('pg');

const pool = new Pool({
    user: 'raouf',
    host: 'localhost',
    database: 'Gestion_marches',
    password: '12345678',
    port: 5432,
});

async function testQuery() {
    try {
        console.log('Testing getAllArticles with search query...');
        const search = 'test'; // Example search term
        let query = `
            SELECT a.codart, a.designation, a.pu, a.unite as code_unite, f.codfam, f.famille, u.designation as unite_designation
            FROM article a
            LEFT JOIN famille f ON a.codfam = f.codfam
            LEFT JOIN unite u ON a.unite = u.codunitee
            WHERE 1=1
        `;
        const params = [];
        let paramCount = 0;

        if (search) {
            paramCount++;
            query += ` AND (a.designation ILIKE $${paramCount} OR a.codart ILIKE $${paramCount} OR f.famille ILIKE $${paramCount})`;
            params.push(`%${search}%`);
        }

        query += ` ORDER BY a.codart`;

        console.log('Query:', query);
        console.log('Params:', params);

        const result = await pool.query(query, params);
        console.log('Query successful!');
        console.log('Row count:', result.rowCount);
        if (result.rows.length > 0) {
            console.log('First row:', result.rows[0]);
        }
    } catch (err) {
        console.error('Query failed:', err);
    } finally {
        pool.end();
    }
}

testQuery();
