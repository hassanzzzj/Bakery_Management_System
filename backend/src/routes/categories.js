const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

// GET / - List all categories
router.get('/', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
        res.json(categories);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST / - Create category (admin/manager)
router.post('/', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
    try {
        const { name, description } = req.body;
        if (!name) {
            return res.status(400).json({ error: 'Category name is required' });
        }

        const db = getDb();
        const result = db.prepare(`
            INSERT INTO categories (name, description) VALUES (?, ?)
        `).run(name, description || null);

        const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(category);
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Category name already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// PUT /:id - Update category (admin/manager)
router.put('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const db = getDb();
        const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        db.prepare(`
            UPDATE categories SET name = ?, description = ? WHERE id = ?
        `).run(name || category.name, description !== undefined ? description : category.description, id);

        const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
        res.json(updated);
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Category name already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// DELETE /:id - Delete category (admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
    try {
        const { id } = req.params;
        const db = getDb();

        const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        const productCount = db.prepare('SELECT COUNT(*) as count FROM products WHERE category_id = ?').get(id);
        if (productCount.count > 0) {
            return res.status(400).json({ error: 'Cannot delete category with existing products' });
        }

        db.prepare('DELETE FROM categories WHERE id = ?').run(id);
        res.json({ message: 'Category deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
