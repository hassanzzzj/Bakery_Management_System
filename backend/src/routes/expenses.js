const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

// GET / - List expenses
router.get('/', authMiddleware, (req, res) => {
    try {
        const { category, from, to, page = 1, limit = 50 } = req.query;
        const db = getDb();

        let query = `
            SELECT e.*, u.full_name as user_name
            FROM expenses e
            JOIN users u ON e.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (category) {
            query += ' AND e.category = ?';
            params.push(category);
        }
        if (from) {
            query += ' AND e.expense_date >= ?';
            params.push(from);
        }
        if (to) {
            query += ' AND e.expense_date <= ?';
            params.push(to);
        }

        query += ' ORDER BY e.id DESC';

        const countQuery = `SELECT COUNT(*) as total FROM expenses e WHERE 1=1` +
            (category ? ' AND e.category = ?' : '') +
            (from ? ' AND e.expense_date >= ?' : '') +
            (to ? ' AND e.expense_date <= ?' : '');
        const countParams = [];
        if (category) countParams.push(category);
        if (from) countParams.push(from);
        if (to) countParams.push(to);
        const total = db.prepare(countQuery).get(...countParams).total;

        query += ' LIMIT ? OFFSET ?';
        params.push(Number(limit), (Number(page) - 1) * Number(limit));

        const expenses = db.prepare(query).all(...params);

        res.json({ expenses, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /:id - Single expense
router.get('/:id', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const expense = db.prepare(`
            SELECT e.*, u.full_name as user_name
            FROM expenses e
            JOIN users u ON e.user_id = u.id
            WHERE e.id = ?
        `).get(req.params.id);

        if (!expense) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        res.json(expense);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST / - Create expense (admin/manager)
router.post('/', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
    try {
        const { category, amount, description, expense_date } = req.body;
        if (!category || !amount) {
            return res.status(400).json({ error: 'category and amount are required' });
        }

        const db = getDb();
        const expDate = expense_date || new Date().toISOString().split('T')[0];

        const txn = db.transaction(() => {
            const result = db.prepare(`
                INSERT INTO expenses (user_id, category, amount, description, expense_date)
                VALUES (?, ?, ?, ?, ?)
            `).run(req.user.id, category, amount, description || null, expDate);

            const expenseId = result.lastInsertRowid;

            db.prepare(`
                INSERT INTO cash_transactions (user_id, type, amount, reference_type, reference_id, description)
                VALUES (?, 'out', ?, 'expense', ?, ?)
            `).run(req.user.id, amount, expenseId, `Expense: ${category} - ${description || ''}`);

            return db.prepare(`
                SELECT e.*, u.full_name as user_name
                FROM expenses e JOIN users u ON e.user_id = u.id
                WHERE e.id = ?
            `).get(expenseId);
        });

        const expense = txn();
        res.status(201).json(expense);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /:id - Update expense (admin/manager)
router.put('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
    try {
        const { id } = req.params;
        const { category, amount, description, expense_date } = req.body;

        const db = getDb();
        const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
        if (!expense) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        db.prepare(`
            UPDATE expenses SET category = ?, amount = ?, description = ?, expense_date = ?,
            updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(
            category || expense.category,
            amount || expense.amount,
            description !== undefined ? description : expense.description,
            expense_date || expense.expense_date,
            id
        );

        const updated = db.prepare(`
            SELECT e.*, u.full_name as user_name
            FROM expenses e JOIN users u ON e.user_id = u.id
            WHERE e.id = ?
        `).get(id);

        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /:id - Delete expense (admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
    try {
        const { id } = req.params;
        const db = getDb();

        const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
        if (!expense) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        const txn = db.transaction(() => {
            db.prepare("DELETE FROM cash_transactions WHERE reference_type = 'expense' AND reference_id = ?").run(id);
            db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
        });

        txn();
        res.json({ message: 'Expense deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
