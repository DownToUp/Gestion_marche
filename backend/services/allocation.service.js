// allocation.service.js

const pool = require('../config/db');
const logger = require('../services/logger.service');

/**
 * Allocate quantities of articles to beneficiaries for a specific lot.
 * @param {number} lotId - The ID of the lot.
 * @param {Array<{benefId:number, articleId:number, quantity:number}>} allocations - Allocation entries.
 * @returns {Promise<Object>} Result summary.
 */
async function allocateLot(lotId, allocations) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Simple validation: ensure lot exists
        const { rows: lotRows } = await client.query('SELECT id FROM lots WHERE id = $1', [lotId]);
        if (lotRows.length === 0) {
            throw new Error(`Lot ${lotId} not found`);
        }

        // Insert each allocation, respecting the UNIQUE constraint (lot, benef, article)
        const inserted = [];
        for (const { benefId, articleId, quantity } of allocations) {
            if (!benefId || !articleId || !quantity) {
                throw new Error('Invalid allocation entry');
            }
            const insertText = `INSERT INTO allocation (lot_id, benef_id, article_id, quantity)
                         VALUES ($1, $2, $3, $4)
                         ON CONFLICT (lot_id, benef_id, article_id) DO UPDATE SET quantity = EXCLUDED.quantity`;
            const { rows } = await client.query(insertText, [lotId, benefId, articleId, quantity]);
            inserted.push(rows[0]);
        }

        await client.query('COMMIT');
        logger.info(`Allocation completed for lot ${lotId}`, { count: allocations.length });
        return { lotId, allocationsInserted: inserted.length };
    } catch (err) {
        await client.query('ROLLBACK');
        logger.error('Allocation transaction failed', { error: err.message });
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { allocateLot };
