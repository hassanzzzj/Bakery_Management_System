const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

// GET / - List cash transactions
router.get('/', authMiddleware, (req, res) => {
    try {
        const { from, to, page = 1, limit = 50 } = req.query;
        const db = getDb();

        let query = `
            SELECT ct.*, u.full_name as user_name
            FROM cash_transactions ct
            JOIN users u ON ct.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (from) {
            query += ' AND date(ct.transaction_date) >= ?';
            params.push(from);
        }
        if (to) {
            query += ' AND date(ct.transaction_date) <= ?';
            params.push(to);
        }

        query += ' ORDER BY ct.id ASC';

        const transactions = db.prepare(query).all(...params);

        // Calculate running balance
        let balance = 0;
        const withBalance = transactions.map(t => {
            if (t.type === 'in') {
                balance += t.amount;
            } else {
                balance -= t.amount;
            }
            return { ...t, running_balance: Math.round(balance * 100) / 100 };
        });

        const total = withBalance.length;
        const offset = (Number(page) - 1) * Number(limit);
        const paged = withBalance.slice(offset, offset + Number(limit));

        res.json({ transactions: paged, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /summary - Summary for date range
router.get('/summary', authMiddleware, (req, res) => {
    try {
        const { from, to } = req.query;
        const db = getDb();

        const today = new Date().toISOString().split('T')[0];
        const dateFrom = from || today;
        const dateTo = to || today;

        const inResult = db.prepare(`
            SELECT COALESCE(SUM(amount), 0) as total_in
            FROM cash_transactions
            WHERE type = 'in' AND date(transaction_date) >= ? AND date(transaction_date) <= ?
        `).get(dateFrom, dateTo);

        const outResult = db.prepare(`
            SELECT COALESCE(SUM(amount), 0) as total_out
            FROM cash_transactions
            WHERE type = 'out' AND date(transaction_date) >= ? AND date(transaction_date) <= ?
        `).get(dateFrom, dateTo);

        const total_in = Math.round(inResult.total_in * 100) / 100;
        const total_out = Math.round(outResult.total_out * 100) / 100;

        res.json({
            total_in,
            total_out,
            net_movement: Math.round((total_in - total_out) * 100) / 100
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
