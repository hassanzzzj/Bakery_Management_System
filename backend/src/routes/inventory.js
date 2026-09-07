const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

// GET / - List all inventory with product info
router.get('/', authMiddleware, (req, res) => {
    try {
        const { search, status, category_id, page = 1, limit = 50 } = req.query;
        const db = getDb();

        let query = `
            SELECT i.id, i.product_id, i.current_stock, i.last_updated,
                   p.name as product_name, p.selling_price, p.cost_price, p.min_stock,
                   c.name as category_name, p.status as product_status
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE 1=1
        `;
        const params = [];

        if (search) {
            query += ' AND p.name LIKE ?';
            params.push(`%${search}%`);
        }
        if (category_id) {
            query += ' AND p.category_id = ?';
            params.push(category_id);
        }

        query += ' ORDER BY p.name ASC';

        let items = db.prepare(query).all(...params);

        // Calculate stock_status in JS
        items = items.map(item => {
            let stock_status;
            if (item.current_stock === 0) {
                stock_status = 'out_of_stock';
            } else if (item.current_stock <= item.min_stock) {
                stock_status = 'low_stock';
            } else {
                stock_status = 'in_stock';
            }
            return { ...item, stock_status };
        });

        // Filter by status after calculating stock_status
        if (status) {
            items = items.filter(item => item.stock_status === status);
        }

        const total = items.length;
        const offset = (Number(page) - 1) * Number(limit);
        items = items.slice(offset, offset + Number(limit));

        res.json({ inventory: items, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /low-stock - Items where current_stock <= min_stock
router.get('/low-stock', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const items = db.prepare(`
            SELECT i.id, i.product_id, i.current_stock, i.last_updated,
                   p.name as product_name, p.selling_price, p.cost_price, p.min_stock,
                   c.name as category_name
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE i.current_stock <= p.min_stock AND p.status = 'active'
            ORDER BY (i.current_stock - p.min_stock) ASC
        `).all();

        res.json(items);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
