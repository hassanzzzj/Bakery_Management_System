require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const { getDb, initDb } = require('../src/config/database');

async function seed() {
  await initDb();
  const db = getDb();

  // Clear existing data (order matters for FK constraints)
  db.exec(`
    DELETE FROM cash_transactions;
    DELETE FROM sale_items;
    DELETE FROM sales;
    DELETE FROM purchase_items;
    DELETE FROM purchases;
    DELETE FROM expenses;
    DELETE FROM inventory;
    DELETE FROM products;
    DELETE FROM categories;
    DELETE FROM users;
    DELETE FROM roles;
  `);

  // Seed roles
  const insertRole = db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)');
  const roles = [
    ['admin', 'Owner / Administrator - Full system access'],
    ['manager', 'Manager - Monitor operations and view reports'],
    ['cashier', 'Cashier - POS access and sales management'],
    ['store_keeper', 'Store Keeper - Inventory and purchase management'],
  ];
  const roleIds = {};
  for (const [name, desc] of roles) {
    const result = insertRole.run(name, desc);
    roleIds[name] = result.lastInsertRowid;
  }

  // Seed users
  const insertUser = db.prepare(
    'INSERT INTO users (username, password, full_name, role_id, status) VALUES (?, ?, ?, ?, ?)'
  );
  const users = [
    ['admin', 'admin123', 'Amir Ali', 'admin'],
    ['manager', 'manager123', 'Sara Khan', 'manager'],
    ['cashier', 'cashier123', 'Ahmed Raza', 'cashier'],
    ['storekeeper', 'store123', 'Fatima Noor', 'store_keeper'],
  ];
  for (const [username, password, fullName, role] of users) {
    const hash = bcrypt.hashSync(password, 10);
    insertUser.run(username, hash, fullName, roleIds[role], 'active');
  }

  // Seed categories
  const insertCategory = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
  const categories = [
    ['Bread', 'Fresh baked breads and buns'],
    ['Cakes', 'Celebration and everyday cakes'],
    ['Pastries', 'Cream puffs, croissants, and pastries'],
    ['Biscuits', 'Cookies and biscuits'],
    ['Snacks', 'Chips, samosas, and savory snacks'],
    ['Drinks', 'Cold drinks, juices, and water'],
    ['Dairy', 'Milk, yogurt, and dairy products'],
    ['Confectionery', 'Chocolates, candies, and sweets'],
  ];
  const catIds = {};
  for (const [name, desc] of categories) {
    const result = insertCategory.run(name, desc);
    catIds[name] = result.lastInsertRowid;
  }

  // Seed products
  const insertProduct = db.prepare(
    'INSERT INTO products (name, category_id, selling_price, cost_price, min_stock, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const products = [
    ['Milk Bread', 'Bread', 180, 120, 10, 'active'],
    ['Whole Wheat Bread', 'Bread', 200, 140, 10, 'active'],
    ['Garlic Bread', 'Bread', 250, 160, 8, 'active'],
    ['Burger Buns', 'Bread', 150, 90, 12, 'active'],
    ['Chocolate Cake', 'Cakes', 1200, 700, 3, 'active'],
    ['Vanilla Cake', 'Cakes', 1000, 600, 3, 'active'],
    ['Red Velvet Cake', 'Cakes', 1500, 900, 2, 'active'],
    ['Fruit Cake', 'Cakes', 1100, 650, 3, 'active'],
    ['Cream Pastry', 'Pastries', 180, 100, 15, 'active'],
    ['Chocolate Pastry', 'Pastries', 200, 110, 15, 'active'],
    ['Chicken Puff', 'Pastries', 150, 80, 20, 'active'],
    ['Croissant', 'Pastries', 220, 130, 10, 'active'],
    ['Chocolate Biscuits', 'Biscuits', 120, 70, 20, 'active'],
    ['Coconut Cookies', 'Biscuits', 100, 55, 25, 'active'],
    ['Butter Cookies', 'Biscuits', 150, 85, 20, 'active'],
    ['Digestive Biscuits', 'Biscuits', 90, 50, 30, 'active'],
    ['Potato Chips', 'Snacks', 80, 50, 30, 'active'],
    ['Samosa (Pack)', 'Snacks', 200, 120, 10, 'active'],
    ['French Fries (Frozen)', 'Snacks', 350, 220, 8, 'active'],
    ['Coca Cola 1.5L', 'Drinks', 200, 160, 15, 'active'],
    ['Pepsi 1.5L', 'Drinks', 200, 160, 15, 'active'],
    ['Mineral Water 1.5L', 'Drinks', 100, 60, 25, 'active'],
    ['Fresh Juice', 'Drinks', 250, 140, 10, 'active'],
    ['Milk 1L', 'Dairy', 230, 190, 10, 'active'],
    ['Yogurt 1kg', 'Dairy', 280, 200, 8, 'active'],
    ['Chocolate Bar', 'Confectionery', 100, 60, 30, 'active'],
    ['Toffees (Pack)', 'Confectionery', 80, 45, 40, 'active'],
    ['Gummy Bears', 'Confectionery', 120, 70, 25, 'active'],
  ];
  const productIds = {};
  for (const [name, cat, sell, cost, minStock, status] of products) {
    const result = insertProduct.run(name, catIds[cat], sell, cost, minStock, status);
    productIds[name] = result.lastInsertRowid;
  }

  // Seed inventory
  const insertInventory = db.prepare(
    'INSERT INTO inventory (product_id, current_stock, last_updated) VALUES (?, ?, CURRENT_TIMESTAMP)'
  );
  const stockLevels = {
    'Milk Bread': 45, 'Whole Wheat Bread': 38, 'Garlic Bread': 22, 'Burger Buns': 50,
    'Chocolate Cake': 8, 'Vanilla Cake': 6, 'Red Velvet Cake': 4, 'Fruit Cake': 7,
    'Cream Pastry': 55, 'Chocolate Pastry': 48, 'Chicken Puff': 60, 'Croissant': 30,
    'Chocolate Biscuits': 80, 'Coconut Cookies': 65, 'Butter Cookies': 55, 'Digestive Biscuits': 90,
    'Potato Chips': 100, 'Samosa (Pack)': 25, 'French Fries (Frozen)': 18,
    'Coca Cola 1.5L': 40, 'Pepsi 1.5L': 35, 'Mineral Water 1.5L': 60, 'Fresh Juice': 20,
    'Milk 1L': 25, 'Yogurt 1kg': 15,
    'Chocolate Bar': 95, 'Toffees (Pack)': 120, 'Gummy Bears': 70,
  };
  for (const [name, stock] of Object.entries(stockLevels)) {
    if (productIds[name]) {
      insertInventory.run(productIds[name], stock);
    }
  }

  // Seed purchases (last 30 days)
  const insertPurchase = db.prepare(
    'INSERT INTO purchases (purchase_date, total_amount, notes, user_id) VALUES (?, ?, ?, ?)'
  );
  const insertPurchaseItem = db.prepare(
    'INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost) VALUES (?, ?, ?, ?, ?)'
  );

  const purchaseData = [
    {
      date: daysAgo(25), items: [
        ['Milk Bread', 50, 120], ['Whole Wheat Bread', 40, 140], ['Garlic Bread', 25, 160],
        ['Burger Buns', 60, 90],
      ], notes: 'Weekly bread stock'
    },
    {
      date: daysAgo(20), items: [
        ['Chocolate Cake', 5, 700], ['Vanilla Cake', 4, 600], ['Red Velvet Cake', 3, 900],
      ], notes: 'Cake restock'
    },
    {
      date: daysAgo(15), items: [
        ['Cream Pastry', 60, 100], ['Chocolate Pastry', 50, 110], ['Chicken Puff', 70, 80],
        ['Croissant', 35, 130],
      ], notes: 'Pastry ingredients and supplies'
    },
    {
      date: daysAgo(10), items: [
        ['Coca Cola 1.5L', 48, 160], ['Pepsi 1.5L', 48, 160], ['Mineral Water 1.5L', 72, 60],
        ['Fresh Juice', 24, 140],
      ], notes: 'Drinks shipment'
    },
    {
      date: daysAgo(5), items: [
        ['Potato Chips', 120, 50], ['Chocolate Bar', 100, 60], ['Toffees (Pack)', 150, 45],
        ['Gummy Bears', 80, 70],
      ], notes: 'Snacks and confectionery restock'
    },
    {
      date: daysAgo(2), items: [
        ['Milk Bread', 40, 120], ['Burger Buns', 50, 90], ['Cream Pastry', 50, 100],
        ['Milk 1L', 30, 190], ['Yogurt 1kg', 20, 200],
      ], notes: 'Regular restock'
    },
  ];

  for (const purchase of purchaseData) {
    let total = 0;
    const items = purchase.items.map(([name, qty, cost]) => {
      const costTotal = qty * cost;
      total += costTotal;
      return [productIds[name], qty, cost, costTotal];
    });
    const result = insertPurchase.run(purchase.date, total, purchase.notes, 1);
    for (const [productId, qty, cost, costTotal] of items) {
      insertPurchaseItem.run(result.lastInsertRowid, productId, qty, cost, costTotal);
    }
  }

  // Seed sales (last 30 days)
  const insertSale = db.prepare(
    'INSERT INTO sales (sale_date, total_amount, payment_method, user_id, status) VALUES (?, ?, ?, ?, ?)'
  );
  const insertSaleItem = db.prepare(
    'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)'
  );

  // Generate daily sales
  for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
    const saleDate = daysAgo(dayOffset);
    const numSales = Math.floor(Math.random() * 4) + 2; // 2-5 sales per day

    for (let s = 0; s < numSales; s++) {
      const numItems = Math.floor(Math.random() * 4) + 1; // 1-4 items per sale
      const items = [];
      const usedProducts = new Set();
      const productNames = Object.keys(productIds);

      for (let i = 0; i < numItems; i++) {
        let productName;
        do {
          productName = productNames[Math.floor(Math.random() * productNames.length)];
        } while (usedProducts.has(productName));
        usedProducts.add(productName);

        const product = products.find(p => p[0] === productName);
        if (product) {
          const qty = Math.floor(Math.random() * 5) + 1;
          items.push([productIds[productName], qty, product[2], qty * product[2]]);
        }
      }

      if (items.length > 0) {
        const total = items.reduce((sum, [, , , subtotal]) => sum + subtotal, 0);
        const saleResult = insertSale.run(saleDate, total, 'cash', 3, 'completed');
        for (const [productId, qty, price, subtotal] of items) {
          insertSaleItem.run(saleResult.lastInsertRowid, productId, qty, price, subtotal);
        }
      }
    }
  }

  // Seed expenses (last 30 days)
  const insertExpense = db.prepare(
    'INSERT INTO expenses (category, amount, description, expense_date, user_id) VALUES (?, ?, ?, ?, ?)'
  );
  const expenseData = [
    ['Utilities', 15000, 'Electricity bill - monthly', daysAgo(28)],
    ['Utilities', 4500, 'Gas bill - monthly', daysAgo(27)],
    ['Rent', 45000, 'Monthly shop rent', daysAgo(26)],
    ['Supplies', 8500, 'Flour and baking supplies', daysAgo(22)],
    ['Maintenance', 3000, 'Oven repair', daysAgo(18)],
    ['Transportation', 2500, 'Delivery van fuel', daysAgo(15)],
    ['Supplies', 5200, 'Packaging materials', daysAgo(12)],
    ['Utilities', 2000, 'Water bill', daysAgo(10)],
    ['Miscellaneous', 1500, 'Cleaning supplies', daysAgo(7)],
    ['Supplies', 6800, 'Sugar and butter stock', daysAgo(4)],
    ['Transportation', 2000, 'Delivery van fuel', daysAgo(2)],
    ['Maintenance', 4500, 'Refrigerator servicing', daysAgo(1)],
  ];
  for (const [category, amount, description, date] of expenseData) {
    insertExpense.run(category, amount, description, date, 1);
  }

  // Seed cash transactions
  const insertCash = db.prepare(
    'INSERT INTO cash_transactions (type, amount, description, reference_id, reference_type, transaction_date, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  // Generate cash transactions from sales
  const sales = db.prepare('SELECT id, total_amount, sale_date FROM sales ORDER BY sale_date').all();
  for (const sale of sales) {
    insertCash.run('in', sale.total_amount, 'Sale revenue', sale.id, 'sale', sale.sale_date, 3);
  }

  // Generate cash transactions from expenses
  const expenses = db.prepare('SELECT id, amount, expense_date, description FROM expenses ORDER BY expense_date').all();
  for (const expense of expenses) {
    insertCash.run('out', expense.amount, expense.description, expense.id, 'expense', expense.expense_date, 1);
  }

  // Generate cash transactions from purchases
  const purchases = db.prepare('SELECT id, total_amount, purchase_date FROM purchases ORDER BY purchase_date').all();
  for (const purchase of purchases) {
    insertCash.run('out', purchase.total_amount, 'Purchase payment', purchase.id, 'purchase', purchase.purchase_date, 1);
  }

  console.log('Seed data created successfully!');
  console.log('---');
  console.log('Default login credentials:');
  console.log('  Admin:       admin / admin123');
  console.log('  Manager:     manager / manager123');
  console.log('  Cashier:     cashier / cashier123');
  console.log('  Store Keeper: storekeeper / store123');

  db.save();
  console.log('Database saved to disk.');
}

function daysAgo(n) {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return date.toISOString().split('T')[0];
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
