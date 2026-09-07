const router = require('express').Router();
const { getDb } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

// GET / - Dashboard data
router.get('/', authMiddleware, (req, res) => {
    try {
        const db = getDb();
        const today = new Date().toISOString().split('T')[0];

        // Today's sales
        const todaySales = db.prepare(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM sales WHERE date(sale_date) = ?
        `).get(today);

        // Today's expenses
        const todayExpenses = db.prepare(`
            SELECT COALESCE(SUM(amount), 0) as total
            FROM expenses WHERE expense_date = ?
        `).get(today);

        // Total active products
        const totalProducts = db.prepare(`
            SELECT COUNT(*) as count FROM products WHERE status = 'active'
        `).get();

        // Low stock count
        const lowStockCount = db.prepare(`
            SELECT COUNT(*) as count FROM inventory i
            JOIN products p ON i.product_id = p.id
            WHERE i.current_stock <= p.min_stock AND p.status = 'active'
        `).get();

        // Today's transactions count
        const todayTransactions = db.prepare(`
            SELECT COUNT(*) as count FROM sales WHERE date(sale_date) = ?
        `).get(today);

        // Last 7 days sales data
        const salesData = db.prepare(`
            SELECT date(sale_date) as date, COALESCE(SUM(total_amount), 0) as sales
            FROM sales
            WHERE date(sale_date) >= date(?, '-6 days')
            GROUP BY date(sale_date)
            ORDER BY date ASC
        `).all(today);

        // Last 7 days expense data
        const expenseData = db.prepare(`
            SELECT expense_date as date, COALESCE(SUM(amount), 0) as expenses
            FROM expenses
            WHERE expense_date >= date(?, '-6 days')
            GROUP BY expense_date
            ORDER BY date ASC
        `).all(today);

        // Top 5 products by quantity sold
        const topProducts = db.prepare(`
            SELECT p.name, SUM(si.quantity) as total_sold
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            GROUP BY si.product_id
            ORDER BY total_sold DESC
            LIMIT 5
        `).all();

        // Bottom 5 stock items
        const lowStockItems = db.prepare(`
            SELECT p.id, p.name, p.selling_price, p.min_stock,
                   c.name as category_name,
                   COALESCE(i.current_stock, 0) as current_stock
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.status = 'active'
            ORDER BY i.current_stock ASC
            LIMIT 5
        `).all();

        // Recent 5 sales
        const recentSales = db.prepare(`
            SELECT s.*, u.full_name as user_name,
                   (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) as item_count
            FROM sales s
            JOIN users u ON s.user_id = u.id
            ORDER BY s.id DESC
            LIMIT 5
        `).all();

        res.json({
            todaySales: Math.round(todaySales.total * 100) / 100,
            todayExpenses: Math.round(todayExpenses.total * 100) / 100,
            totalProducts: totalProducts.count,
            lowStockCount: lowStockCount.count,
            todayTransactions: todayTransactions.count,
            salesData: salesData.map(s => ({ ...s, sales: Math.round(s.sales * 100) / 100 })),
            expenseData: expenseData.map(e => ({ ...e, expenses: Math.round(e.expenses * 100) / 100 })),
            topProducts,
            lowStockItems,
            recentSales
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
