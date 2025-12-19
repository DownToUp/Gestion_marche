// allocation.routes.js

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const logger = require('../services/logger.service');
const { broadcast } = require('../services/notification.service');
const allocationService = require('../services/allocation.service');

/**
 * POST /allocate
 * Body: {
 *   lotId: number,
 *   allocations: [
 *     { benefId: number, articleId: number, quantity: number }
 *   ]
 * }
 */
router.post('/allocate', async (req, res) => {
    const { lotId, allocations } = req.body;
    if (!lotId || !Array.isArray(allocations) || allocations.length === 0) {
        return res.status(400).json({ error: 'Invalid payload' });
    }
    try {
        const result = await allocationService.allocateLot(lotId, allocations);
        logger.info(`Allocation successful for lot ${lotId}`);
        broadcast({ type: 'ALLOCATION_DONE', message: `Lot ${lotId} allocation completed` });
        res.status(201).json(result);
    } catch (err) {
        logger.error('❌ Allocation error:', { error: err.message, payload: req.body });
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
