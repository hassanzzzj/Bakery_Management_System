const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { getDb } = require('../config/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

// GET / - List all users (admin only)
router.get('/', authMiddleware, requireRole('admin'), (req, res) => {
    try {
        const db = getDb();
        const users = db.prepare(`
            SELECT u.id, u.username, u.full_name, u.role_id, u.status, u.created_at, u.updated_at,
                   r.name as role
            FROM users u
            JOIN roles r ON u.role_id = r.id
            ORDER BY u.id
        `).all();

        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST / - Create user (admin only)
router.post('/', authMiddleware, requireRole('admin'), (req, res) => {
    try {
        const { username, password, full_name, role_id } = req.body;
        if (!username || !password || !full_name || !role_id) {
            return res.status(400).json({ error: 'username, password, full_name, and role_id are required' });
        }

        const db = getDb();
        const hashedPassword = bcrypt.hashSync(password, 10);

        const result = db.prepare(`
            INSERT INTO users (username, password, full_name, role_id, status)
            VALUES (?, ?, ?, ?, 'active')
        `).run(username, hashedPassword, full_name, role_id);

        const user = db.prepare(`
            SELECT u.id, u.username, u.full_name, u.role_id, u.status, r.name as role
            FROM users u JOIN roles r ON u.role_id = r.id
            WHERE u.id = ?
        `).get(result.lastInsertRowid);

        res.status(201).json(user);
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Username already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// PUT /:id - Update user (admin only)
router.put('/:id', authMiddleware, requireRole('admin'), (req, res) => {
    try {
        const { id } = req.params;
        const { full_name, role_id, status, password } = req.body;

        const db = getDb();
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (password) {
            const hashedPassword = bcrypt.hashSync(password, 10);
            db.prepare(`
                UPDATE users SET full_name = ?, role_id = ?, status = ?, password = ? WHERE id = ?
            `).run(full_name || user.full_name, role_id || user.role_id, status || user.status, hashedPassword, id);
        } else {
            db.prepare(`
                UPDATE users SET full_name = ?, role_id = ?, status = ? WHERE id = ?
            `).run(full_name || user.full_name, role_id || user.role_id, status || user.status, id);
        }

        const updated = db.prepare(`
            SELECT u.id, u.username, u.full_name, u.role_id, u.status, r.name as role
            FROM users u JOIN roles r ON u.role_id = r.id
            WHERE u.id = ?
        `).get(id);

        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
