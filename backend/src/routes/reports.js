const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

// GET /sales - Sales report
router.get('/sales', authMiddleware, (req, res) => {
    try {
        const { from, to, product_id, category_id } = req.query;
        const db = getDb();

        let query = `
            SELECT s.id, s.sale_date, s.total_amount, s.payment_method, u.full_name as user_name,
                   si.product_id, si.quantity, si.unit_price, si.subtotal,
                   p.name as product_name, c.name as category_name
            FROM sales s
            JOIN users u ON s.user_id = u.id
            JOIN sale_items si ON s.id = si.sale_id
            JOIN products p ON si.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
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
        if (product_id) {
            query += ' AND si.product_id = ?';
            params.push(product_id);
        }
        if (category_id) {
            query += ' AND p.category_id = ?';
            params.push(category_id);
        }

        query += ' ORDER BY s.id DESC';

        const rows = db.prepare(query).all(...params);

        const total_revenue = rows.reduce((sum, r) => sum + r.subtotal, 0);
        const transaction_count = new Set(rows.map(r => r.id)).size;
        const items_sold = rows.reduce((sum, r) => sum + r.quantity, 0);

        res.json({
            items: rows,
            summary: {
                total_revenue: Math.round(total_revenue * 100) / 100,
                transaction_count,
                items_sold
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /inventory - Inventory report
router.get('/inventory', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const items = db.prepare(`
            SELECT p.id, p.name as product_name, c.name as category_name,
                   p.cost_price, p.selling_price, p.status,
                   COALESCE(i.current_stock, 0) as current_stock,
                   p.min_stock,
                   ROUND(COALESCE(i.current_stock, 0) * p.cost_price, 2) as stock_value
            FROM products p
            LEFT JOIN inventory i ON p.id = i.product_id
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.name ASC
        `).all();

        const total_value = items.reduce((sum, item) => sum + (item.stock_value || 0), 0);

        res.json({
            items,
            total_value: Math.round(total_value * 100) / 100
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /expenses - Expense report
router.get('/expenses', authMiddleware, (req, res) => {
    try {
        const { from, to, category } = req.query;
        const db = getDb();

        let query = `
            SELECT e.*, u.full_name as user_name
            FROM expenses e
            JOIN users u ON e.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (from) {
            query += ' AND e.expense_date >= ?';
            params.push(from);
        }
        if (to) {
            query += ' AND e.expense_date <= ?';
            params.push(to);
        }
        if (category) {
            query += ' AND e.category = ?';
            params.push(category);
        }

        query += ' ORDER BY e.category, e.id DESC';

        const expenses = db.prepare(query).all(...params);

        const grouped = {};
        let total = 0;
        for (const exp of expenses) {
            if (!grouped[exp.category]) {
                grouped[exp.category] = { category: exp.category, total: 0, count: 0, items: [] };
            }
            grouped[exp.category].total += exp.amount;
            grouped[exp.category].count += 1;
            grouped[exp.category].items.push(exp);
            total += exp.amount;
        }

        res.json({
            categories: Object.values(grouped).map(g => ({
                ...g,
                total: Math.round(g.total * 100) / 100
            })),
            total: Math.round(total * 100) / 100
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /purchases - Purchase report
router.get('/purchases', authMiddleware, (req, res) => {
    try {
        const { from, to } = req.query;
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

        const purchases = db.prepare(query).all(...params);

        // Attach items to each purchase
        for (const purchase of purchases) {
            purchase.items = db.prepare(`
                SELECT pi.*, pr.name as product_name
                FROM purchase_items pi
                JOIN products pr ON pi.product_id = pr.id
                WHERE pi.purchase_id = ?
            `).all(purchase.id);
        }

        const total_cost = purchases.reduce((sum, p) => sum + p.total_amount, 0);

        res.json({
            purchases,
            total_cost: Math.round(total_cost * 100) / 100,
            transaction_count: purchases.length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /top-selling - Top selling products
router.get('/top-selling', authMiddleware, (req, res) => {
    try {
        const { limit = 10 } = req.query;
        const db = getDb();

        const products = db.prepare(`
            SELECT p.id, p.name as product_name, c.name as category_name,
                   p.selling_price,
                   COALESCE(SUM(si.quantity), 0) as total_sold,
                   COALESCE(SUM(si.subtotal), 0) as total_revenue
            FROM products p
            LEFT JOIN sale_items si ON p.id = si.product_id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.status = 'active'
            GROUP BY p.id
            ORDER BY total_sold DESC
            LIMIT ?
        `).all(Number(limit));

        res.json(products.map(p => ({
            ...p,
            total_revenue: Math.round(p.total_revenue * 100) / 100
        })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /slow-selling - Slow selling products
router.get('/slow-selling', authMiddleware, (req, res) => {
    try {
        const { limit = 10 } = req.query;
        const db = getDb();

        const products = db.prepare(`
            SELECT p.id, p.name as product_name, c.name as category_name,
                   p.selling_price,
                   COALESCE(SUM(si.quantity), 0) as total_sold,
                   COALESCE(i.current_stock, 0) as current_stock
            FROM products p
            LEFT JOIN sale_items si ON p.id = si.product_id
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN inventory i ON p.id = i.product_id
            WHERE p.status = 'active'
            GROUP BY p.id
            ORDER BY total_sold ASC
            LIMIT ?
        `).all(Number(limit));

        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /profit-loss - Profit/loss report
router.get('/profit-loss', authMiddleware, (req, res) => {
    try {
        const { from, to } = req.query;
        const db = getDb();

        let revenueFilter = '';
        let expenseFilter = '';
        let costFilter = '';
        const revenueParams = [];
        const expenseParams = [];
        const costParams = [];

        if (from && to) {
            revenueFilter = ' AND date(sale_date) >= ? AND date(sale_date) <= ?';
            revenueParams.push(from, to);

            expenseFilter = ' AND expense_date >= ? AND expense_date <= ?';
            expenseParams.push(from, to);

            costFilter = ' AND date(s.sale_date) >= ? AND date(s.sale_date) <= ?';
            costParams.push(from, to);
        }

        const totalRevenue = db.prepare(`
            SELECT COALESCE(SUM(total_amount), 0) as total FROM sales WHERE 1=1 ${revenueFilter}
        `).get(...revenueParams);

        const totalExpenses = db.prepare(`
            SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE 1=1 ${expenseFilter}
        `).get(...expenseParams);

        // Cost of goods sold: sum of (sale_item quantity * product cost_price)
        const totalCost = db.prepare(`
            SELECT COALESCE(SUM(si.quantity * p.cost_price), 0) as total
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            JOIN sales s ON si.sale_id = s.id
            WHERE 1=1 ${costFilter}
        `).get(...costParams);

        const revenue = Math.round(totalRevenue.total * 100) / 100;
        const cost = Math.round(totalCost.total * 100) / 100;
        const expenses = Math.round(totalExpenses.total * 100) / 100;
        const profit = Math.round((revenue - cost - expenses) * 100) / 100;

        res.json({
            total_revenue: revenue,
            total_cost: cost,
            total_expenses: expenses,
            profit,
            period: { from: from || null, to: to || null }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /cash-flow - Cash flow report
router.get('/cash-flow', authMiddleware, (req, res) => {
    try {
        const { from, to } = req.query;
        const db = getDb();

        let query = `
            SELECT date(transaction_date) as date, type,
                   COALESCE(SUM(amount), 0) as total
            FROM cash_transactions
            WHERE 1=1
        `;
        const params = [];

        if (from) {
            query += ' AND date(transaction_date) >= ?';
            params.push(from);
        }
        if (to) {
            query += ' AND date(transaction_date) <= ?';
            params.push(to);
        }

        query += ' GROUP BY date(transaction_date), type ORDER BY date ASC';

        const rows = db.prepare(query).all(...params);

        // Group by date
        const daily = {};
        for (const row of rows) {
            if (!daily[row.date]) {
                daily[row.date] = { date: row.date, inflow: 0, outflow: 0 };
            }
            if (row.type === 'in') {
                daily[row.date].inflow = Math.round(row.total * 100) / 100;
            } else {
                daily[row.date].outflow = Math.round(row.total * 100) / 100;
            }
        }

        const result = Object.values(daily).map(d => ({
            ...d,
            net: Math.round((d.inflow - d.outflow) * 100) / 100
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
