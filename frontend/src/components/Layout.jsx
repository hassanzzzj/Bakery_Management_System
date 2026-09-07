import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  Warehouse,
  ShoppingCart,
  ShoppingBag,
  Receipt,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/inventory', label: 'Inventory', icon: Warehouse },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart },
  { to: '/sales', label: 'Sales', icon: ShoppingBag },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/cash', label: 'Cash', icon: Wallet },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const pageTitles = {
  '/': 'Dashboard',
  '/products': 'Products',
  '/inventory': 'Inventory',
  '/purchases': 'Purchases',
  '/sales': 'Sales (POS)',
  '/expenses': 'Expenses',
  '/cash': 'Cash Management',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentPath = location.pathname;
  const pageTitle = pageTitles[currentPath] || 'Dashboard';

  const handleLogout = () => {
    logout();
  };

  const roleLabel = user?.role === 'admin' ? 'Admin' : 'Staff';

  return (
    <div className="min-h-screen bg-cream-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-primary-700 z-50 transform transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:z-auto flex flex-col`}
      >
        {/* Logo */}
        <div className="p-5 border-b border-primary-600">
          <h1 className="text-xl font-bold text-white tracking-wide">ALI BAKERY</h1>
          <p className="text-primary-200 text-xs mt-0.5">Management System</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-5 py-2.5 mx-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-600 text-white border-l-4 border-accent-400 pl-4'
                    : 'text-primary-200 hover:bg-primary-600 hover:text-white border-l-4 border-transparent pl-4'
                }`
              }
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User info at bottom */}
        <div className="p-4 border-t border-primary-600">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-accent-400 flex items-center justify-center text-white text-sm font-semibold">
              {(user?.full_name || user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {user?.full_name || user?.username || 'User'}
              </p>
              <p className="text-primary-300 text-xs">{roleLabel}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-primary-300 hover:text-white transition-colors p-1"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-600 hover:text-primary-700 p-1"
            >
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-primary-800">{pageTitle}</h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 hidden sm:block">
              {user?.full_name || user?.username}
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                user?.role === 'admin'
                  ? 'bg-accent-50 text-accent-600'
                  : 'bg-primary-50 text-primary-600'
              }`}
            >
              {roleLabel}
            </span>
            <button
              onClick={handleLogout}
              className="text-gray-500 hover:text-danger-500 transition-colors p-1 hidden lg:block"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
