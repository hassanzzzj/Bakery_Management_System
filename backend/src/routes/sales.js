const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

// GET / - List sales
router.get('/', authMiddleware, (req, res) => {
    try {
        const { from, to, page = 1, limit = 50 } = req.query;
        const db = getDb();

        let query = `
            SELECT s.*, u.full_name as user_name
            FROM sales s
            JOIN users u ON s.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (from) {
            query += ' AND date(s.sale_date) >= ?';
            params.push(from);
        }
        if (to) {
            query += ' AND date(s.sale_date) <= ?';
            params.push(to);
        }

        query += ' ORDER BY s.id DESC';

        const countQuery = `SELECT COUNT(*) as total FROM sales s WHERE 1=1` +
            (from ? ' AND date(s.sale_date) >= ?' : '') +
            (to ? ' AND date(s.sale_date) <= ?' : '');
        const countParams = [];
        if (from) countParams.push(from);
        if (to) countParams.push(to);
        const total = db.prepare(countQuery).get(...countParams).total;

        query += ' LIMIT ? OFFSET ?';
        params.push(Number(limit), (Number(page) - 1) * Number(limit));

        const sales = db.prepare(query).all(...params);

        res.json({ sales, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /:id - Single sale with items
router.get('/:id', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const sale = db.prepare(`
            SELECT s.*, u.full_name as user_name
            FROM sales s
            JOIN users u ON s.user_id = u.id
            WHERE s.id = ?
        `).get(req.params.id);

        if (!sale) {
            return res.status(404).json({ error: 'Sale not found' });
        }

        const items = db.prepare(`
            SELECT si.*, pr.name as product_name
            FROM sale_items si
            JOIN products pr ON si.product_id = pr.id
            WHERE si.sale_id = ?
        `).all(req.params.id);

        res.json({ ...sale, items });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST / - Create sale (admin/cashier) - TRANSACTION
router.post('/', authMiddleware, requireRole('admin', 'cashier'), (req, res) => {
    try {
        const { items, payment_method } = req.body;
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Items array is required' });
        }

        for (const item of items) {
            if (!item.product_id || !item.quantity) {
                return res.status(400).json({ error: 'Each item must have product_id and quantity' });
            }
        }

        const db = getDb();

        const txn = db.transaction(() => {
            const processedItems = [];

            // Fetch prices and check stock
            for (const item of items) {
                const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
                if (!product) {
                    throw new Error(`Product ${item.product_id} not found`);
                }

                const inventory = db.prepare('SELECT current_stock FROM inventory WHERE product_id = ?').get(item.product_id);
                const currentStock = inventory ? inventory.current_stock : 0;

                if (currentStock < item.quantity) {
                    throw new Error(`Insufficient stock for ${product.name}. Available: ${currentStock}, Requested: ${item.quantity}`);
                }

                const unit_price = product.selling_price;
                const subtotal = Math.round(item.quantity * unit_price * 100) / 100;
                processedItems.push({
                    product_id: item.product_id,
                    quantity: item.quantity,
                    unit_price,
                    subtotal,
                    product_name: product.name
                });
            }

            const total_amount = processedItems.reduce((sum, item) => sum + item.subtotal, 0);
            const roundedTotal = Math.round(total_amount * 100) / 100;

            // Insert sale
            const saleResult = db.prepare(`
                INSERT INTO sales (user_id, total_amount, payment_method) VALUES (?, ?, ?)
            `).run(req.user.id, roundedTotal, payment_method || 'cash');

            const saleId = saleResult.lastInsertRowid;

            // Insert items and update inventory
            for (const item of processedItems) {
                db.prepare(`
                    INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
                    VALUES (?, ?, ?, ?, ?)
                `).run(saleId, item.product_id, item.quantity, item.unit_price, item.subtotal);

                db.prepare('UPDATE inventory SET current_stock = current_stock - ?, last_updated = CURRENT_TIMESTAMP WHERE product_id = ?')
                    .run(item.quantity, item.product_id);
            }

            // Insert cash transaction
            db.prepare(`
                INSERT INTO cash_transactions (user_id, type, amount, reference_type, reference_id, description)
                VALUES (?, 'in', ?, 'sale', ?, ?)
            `).run(req.user.id, roundedTotal, saleId, `Sale #${saleId}`);

            // Return created sale
            const sale = db.prepare(`
                SELECT s.*, u.full_name as user_name
                FROM sales s JOIN users u ON s.user_id = u.id
                WHERE s.id = ?
            `).get(saleId);

            const saleItems = db.prepare(`
                SELECT si.*, pr.name as product_name
                FROM sale_items si
                JOIN products pr ON si.product_id = pr.id
                WHERE si.sale_id = ?
            `).all(saleId);

            return { ...sale, items: saleItems };
        });

        const result = txn();
        res.status(201).json(result);
    } catch (err) {
        if (err.message && err.message.includes('Insufficient stock')) {
            return res.status(400).json({ error: err.message });
        }
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
