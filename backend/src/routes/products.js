const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

// GET / - List products with category and stock
router.get('/', authMiddleware, (req, res) => {
    try {
        const { search, category_id, status, page = 1, limit = 50 } = req.query;
        const db = getDb();

        let query = `
            SELECT p.*, c.name as category_name,
                   COALESCE(i.current_stock, 0) as current_stock
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN inventory i ON p.id = i.product_id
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
        if (status) {
            query += ' AND p.status = ?';
            params.push(status);
        }

        // Count total
        const countQuery = query.replace(/SELECT p\.\*.*?FROM/, 'SELECT COUNT(*) as total FROM');
        const total = db.prepare(countQuery).get(...params).total;

        query += ' ORDER BY p.id DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), (Number(page) - 1) * Number(limit));

        const products = db.prepare(query).all(...params);

        res.json({ products, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /:id - Single product
router.get('/:id', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const product = db.prepare(`
            SELECT p.*, c.name as category_name,
                   COALESCE(i.current_stock, 0) as current_stock
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN inventory i ON p.id = i.product_id
            WHERE p.id = ?
        `).get(req.params.id);

        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST / - Create product (admin/manager/store_keeper)
router.post('/', authMiddleware, requireRole('admin', 'manager', 'store_keeper'), (req, res) => {
    try {
        const { name, description, category_id, cost_price, selling_price, min_stock } = req.body;
        if (!name || !category_id || selling_price === undefined) {
            return res.status(400).json({ error: 'name, category_id, and selling_price are required' });
        }

        const db = getDb();
        const txn = db.transaction(() => {
            const result = db.prepare(`
                INSERT INTO products (name, description, category_id, cost_price, selling_price, min_stock, status)
                VALUES (?, ?, ?, ?, ?, ?, 'active')
            `).run(name, description || null, category_id, cost_price || 0, selling_price, min_stock || 5);

            const productId = result.lastInsertRowid;

            db.prepare(`
                INSERT INTO inventory (product_id, current_stock)
                VALUES (?, 0)
            `).run(productId);

            return db.prepare(`
                SELECT p.*, c.name as category_name,
                       COALESCE(i.current_stock, 0) as current_stock
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                LEFT JOIN inventory i ON p.id = i.product_id
                WHERE p.id = ?
            `).get(productId);
        });

        const product = txn();
        res.status(201).json(product);
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Product with that name already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// PUT /:id - Update product (admin/manager/store_keeper)
router.put('/:id', authMiddleware, requireRole('admin', 'manager', 'store_keeper'), (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, category_id, cost_price, selling_price, min_stock } = req.body;

        const db = getDb();
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        db.prepare(`
            UPDATE products SET name = ?, description = ?, category_id = ?, cost_price = ?, selling_price = ?, min_stock = ?,
            updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(
            name || product.name,
            description !== undefined ? description : product.description,
            category_id || product.category_id,
            cost_price !== undefined ? cost_price : product.cost_price,
            selling_price !== undefined ? selling_price : product.selling_price,
            min_stock !== undefined ? min_stock : product.min_stock,
            id
        );

        const updated = db.prepare(`
            SELECT p.*, c.name as category_name,
                   COALESCE(i.current_stock, 0) as current_stock
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN inventory i ON p.id = i.product_id
            WHERE p.id = ?
        `).get(id);

        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /:id - Soft delete (admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
    try {
        const { id } = req.params;
        const db = getDb();

        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        db.prepare("UPDATE products SET status = 'inactive' WHERE id = ?").run(id);
        res.json({ message: 'Product deactivated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
