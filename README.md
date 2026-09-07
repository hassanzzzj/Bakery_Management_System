# ALI BAKERY - Management System

A comprehensive web-based Bakery Management System built for **ALI BAKERY**, Block G, North Nazimabad, Karachi.

## Overview

This system replaces fragmented manual record keeping with a structured, connected digital workflow for managing products, inventory, purchases, sales, billing, expenses, cash flow, and business reporting.

### Business Flow

```
Products → Purchases → Inventory → Sales → Billing → Inventory Update → Expenses & Cash → Dashboard & Reports → Business Decisions
```

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | SQLite (better-sqlite3) |
| Auth | JWT (JSON Web Tokens) |
| Charts | Recharts |
| Icons | Lucide React |

## Quick Start

### Prerequisites
- Node.js v18+
- npm v9+

### Installation

```bash
# 1. Clone the repository
git clone <repo-url>
cd Bakery_Mgmnt_Sys

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install

# 4. Configure environment
cp .env.example .env
# Edit .env with your settings

# 5. Seed the database with demo data
cd ../backend
npm run seed

# 6. Start the backend (from backend/)
npm run dev

# 7. Start the frontend (from frontend/, in a separate terminal)
npm run dev
```

### Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### Default Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin/Owner | admin | admin123 |
| Manager | manager | manager123 |
| Cashier | cashier | cashier123 |
| Store Keeper | storekeeper | store123 |

> **Note**: These are demo credentials. Change passwords before any production use.

## Project Structure

```
/bakery-management-system
├── backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── middleware/       # Auth & error middleware
│   │   ├── routes/          # API route handlers
│   │   └── server.js        # Express app entry
│   ├── database/
│   │   └── seed.js          # Demo data seeder
│   └── tests/               # Backend tests
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # React contexts (Auth)
│   │   ├── pages/           # Page components
│   │   ├── utils/           # Utilities (API client)
│   │   ├── App.jsx          # Router & layout
│   │   └── main.jsx         # Entry point
│   ├── index.html
│   └── tailwind.config.js
├── database/                # SQLite database file
├── docs/                    # Documentation
├── .env.example
└── README.md
```

## Core Modules

### Product Management
- Add, edit, search, filter, and categorize products
- Set selling prices, cost prices, and minimum stock thresholds
- Track product status (active/inactive)

### Inventory Management
- Real-time stock visibility
- Low-stock and out-of-stock detection
- Stock movement tracking through purchases and sales

### Purchase Management
- Record purchases with multiple line items
- Automatic inventory updates on purchase completion
- Purchase history and reporting

### Sales & Billing (POS)
- Fast, cashier-optimized point-of-sale interface
- Product search and cart management
- Automatic inventory deduction on sale
- Receipt generation

### Expense Management
- Record and categorize daily expenses
- Date and category filtering
- Expense reporting

### Cash Management
- Track cash inflows (sales) and outflows (purchases, expenses)
- Daily cash position
- Cash movement reports

### Dashboard
- Today's sales, expenses, and transactions at a glance
- Sales and expense trends (7-day charts)
- Top-selling products and low-stock alerts

### Reports
- Sales reports (daily, by date range, by product)
- Inventory reports with stock valuations
- Expense reports by category
- Purchase reports
- Top-selling and slow-selling products
- Profit/loss summary
- Cash flow analysis

## User Roles

| Role | Access |
|------|--------|
| Admin | Full system access |
| Manager | Dashboard, reports, monitoring |
| Cashier | POS/Sales, product search |
| Store Keeper | Inventory, purchases, stock management |

## API Documentation

All API endpoints are prefixed with `/api/`. Authentication is via JWT Bearer token.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login and get JWT token |
| GET | /api/auth/me | Get current user info |
| GET/POST | /api/products | List/Create products |
| GET/PUT/DELETE | /api/products/:id | Get/Update/Delete product |
| GET | /api/inventory | List inventory with stock levels |
| GET | /api/inventory/low-stock | Get low-stock items |
| GET/POST | /api/purchases | List/Create purchases |
| GET/POST | /api/sales | List/Create sales |
| GET/POST | /api/expenses | List/Create expenses |
| GET | /api/cash | List cash transactions |
| GET | /api/cash/summary | Cash flow summary |
| GET | /api/dashboard | Dashboard data |
| GET | /api/reports/* | Various report endpoints |

## Testing

```bash
# Run backend tests
cd backend
npm test
```

## Development Approach

This project follows **Agile/Scrum** methodology:

- **Sprint 1** (Weeks 1-2): Foundation — Products, Inventory, Purchases
- **Sprint 2** (Weeks 3-4): Core Operations — Sales/POS, Billing, Expenses, Cash
- **Sprint 3** (Weeks 5-6): Insights — Dashboard, Reports, Testing, Polish

## Known Limitations

- Single-location (no multi-branch support)
- SQLite database (suitable for single-user/small team; PostgreSQL recommended for production)
- No barcode scanning (future enhancement)
- No online ordering or e-commerce features
- Cash-only payment method in current POS

## Future Enhancements

- Online customer ordering
- Home delivery management
- Barcode scanning
- Digital payment integration
- Loyalty programs
- Multi-branch support
- Advanced analytics and demand forecasting
- Accounting software integration

## License

Academic project — ALI BAKERY Management System
