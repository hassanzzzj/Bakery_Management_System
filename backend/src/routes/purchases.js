const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

// GET / - List purchases
router.get('/', authMiddleware, (req, res) => {
    try {
        const { from, to, page = 1, limit = 50 } = req.query;
        const db = getDb();

        let query = `
            SELECT p.*, u.full_name as user_name
            FROM purchases p
            JOIN users u ON p.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (from) {
            query += ' AND date(p.purchase_date) >= ?';
            params.push(from);
        }
        if (to) {
            query += ' AND date(p.purchase_date) <= ?';
            params.push(to);
        }

        query += ' ORDER BY p.id DESC';

        const countQuery = `SELECT COUNT(*) as total FROM purchases p WHERE 1=1` +
            (from ? ' AND date(p.purchase_date) >= ?' : '') +
            (to ? ' AND date(p.purchase_date) <= ?' : '');
        const countParams = [];
        if (from) countParams.push(from);
        if (to) countParams.push(to);
        const total = db.prepare(countQuery).get(...countParams).total;

        query += ' LIMIT ? OFFSET ?';
        params.push(Number(limit), (Number(page) - 1) * Number(limit));

        const purchases = db.prepare(query).all(...params);

        res.json({ purchases, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /:id - Single purchase with items
router.get('/:id', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const purchase = db.prepare(`
            SELECT p.*, u.full_name as user_name
            FROM purchases p
            JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
        `).get(req.params.id);

        if (!purchase) {
            return res.status(404).json({ error: 'Purchase not found' });
        }

        const items = db.prepare(`
            SELECT pi.*, pr.name as product_name
            FROM purchase_items pi
            JOIN products pr ON pi.product_id = pr.id
            WHERE pi.purchase_id = ?
        `).all(req.params.id);

        res.json({ ...purchase, items });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST / - Create purchase (admin/store_keeper) - TRANSACTION
router.post('/', authMiddleware, requireRole('admin', 'store_keeper'), (req, res) => {
    try {
        const { items, notes } = req.body;
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Items array is required' });
        }

        for (const item of items) {
            if (!item.product_id || !item.quantity || item.unit_cost === undefined) {
                return res.status(400).json({ error: 'Each item must have product_id, quantity, and unit_cost' });
            }
        }

        const db = getDb();

        const txn = db.transaction(() => {
            // Calculate total
            const total_amount = items.reduce((sum, item) => sum + (item.quantity * item.unit_cost), 0);
            const roundedTotal = Math.round(total_amount * 100) / 100;

            // Insert purchase
            const purchaseResult = db.prepare(`
                INSERT INTO purchases (user_id, total_amount, notes) VALUES (?, ?, ?)
            `).run(req.user.id, roundedTotal, notes || null);

            const purchaseId = purchaseResult.lastInsertRowid;

            // Insert items and update inventory
            for (const item of items) {
                const itemTotal = Math.round(item.quantity * item.unit_cost * 100) / 100;
                db.prepare(`
                    INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost)
                    VALUES (?, ?, ?, ?, ?)
                `).run(purchaseId, item.product_id, item.quantity, item.unit_cost, itemTotal);

                // Check if inventory row exists
                const inv = db.prepare('SELECT * FROM inventory WHERE product_id = ?').get(item.product_id);
                if (inv) {
                    db.prepare('UPDATE inventory SET current_stock = current_stock + ?, last_updated = CURRENT_TIMESTAMP WHERE product_id = ?')
                        .run(item.quantity, item.product_id);
                } else {
                    db.prepare('INSERT INTO inventory (product_id, current_stock) VALUES (?, ?)')
                        .run(item.product_id, item.quantity);
                }
            }

            // Insert cash transaction
            db.prepare(`
                INSERT INTO cash_transactions (user_id, type, amount, reference_type, reference_id, description)
                VALUES (?, 'out', ?, 'purchase', ?, ?)
            `).run(req.user.id, roundedTotal, purchaseId, `Purchase #${purchaseId}`);

            // Return the created purchase
            const purchase = db.prepare(`
                SELECT p.*, u.full_name as user_name
                FROM purchases p JOIN users u ON p.user_id = u.id
                WHERE p.id = ?
            `).get(purchaseId);

            const purchaseItems = db.prepare(`
                SELECT pi.*, pr.name as product_name
                FROM purchase_items pi
                JOIN products pr ON pi.product_id = pr.id
                WHERE pi.purchase_id = ?
            `).all(purchaseId);

            return { ...purchase, items: purchaseItems };
        });

        const result = txn();
        res.status(201).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
