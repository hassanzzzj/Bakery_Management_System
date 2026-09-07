import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Loader2,
  BarChart3,
  Download,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { format, subDays } from 'date-fns';

function formatCurrency(amount) {
  if (amount == null) return 'Rs 0';
  return 'Rs ' + Number(amount).toLocaleString('en-PK');
}

const TABS = [
  { key: 'sales', label: 'Sales' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'purchases', label: 'Purchases' },
  { key: 'top-selling', label: 'Top Selling' },
  { key: 'slow-selling', label: 'Slow Selling' },
  { key: 'profit-loss', label: 'Profit & Loss' },
];

const CHART_COLORS = [
  '#E8852A',
  '#4A8B5C',
  '#4A3728',
  '#C8922A',
  '#B91C1C',
  '#6B4F36',
  '#9B7653',
  '#3B7A4A',
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('sales');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  // Date filters
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [expenseCategory, setExpenseCategory] = useState('');
  const [topLimit, setTopLimit] = useState(10);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setData(null);
    try {
      let endpoint = '';
      const params = new URLSearchParams();

      switch (activeTab) {
        case 'sales':
          endpoint = '/reports/sales';
          if (dateFrom) params.set('from', dateFrom);
          if (dateTo) params.set('to', dateTo);
          break;
        case 'inventory':
          endpoint = '/reports/inventory';
          break;
        case 'expenses':
          endpoint = '/reports/expenses';
          if (dateFrom) params.set('from', dateFrom);
          if (dateTo) params.set('to', dateTo);
          if (expenseCategory) params.set('category', expenseCategory);
          break;
        case 'purchases':
          endpoint = '/reports/purchases';
          if (dateFrom) params.set('from', dateFrom);
          if (dateTo) params.set('to', dateTo);
          break;
        case 'top-selling':
          endpoint = '/reports/top-selling';
          params.set('limit', topLimit);
          break;
        case 'slow-selling':
          endpoint = '/reports/slow-selling';
          params.set('limit', topLimit);
          break;
        case 'profit-loss':
          endpoint = '/reports/profit-loss';
          if (dateFrom) params.set('from', dateFrom);
          if (dateTo) params.set('to', dateTo);
          break;
        default:
          endpoint = '/reports/sales';
      }

      const res = await api.get(`${endpoint}?${params.toString()}`);
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  }, [activeTab, dateFrom, dateTo, expenseCategory, topLimit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const renderDateFilter = () => (
    <div className="flex flex-col sm:flex-row gap-3 items-end">
      <div>
        <label className="block text-xs text-gray-500 mb-1">From</label>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
        />
      </div>
      <div>
        <label className="block text-xs text-gray-500 mb-1">To</label>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
        />
      </div>
    </div>
  );

  const renderSalesTab = () => {
    const salesList = data?.sales || data?.data || (Array.isArray(data) ? data : []);
    const totalRevenue = data?.total_revenue ?? data?.totalRevenue ?? salesList.reduce((s, r) => s + (r.total_amount || 0), 0);
    const transactionCount = data?.total_transactions ?? data?.totalTransactions ?? salesList.length;

    const chartData = salesList.map((s) => ({
      date: s.sale_date ? format(new Date(s.sale_date), 'dd MMM') : s.date || '',
      total: s.total_amount || s.daily_total || 0,
    }));

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <p className="text-xs text-gray-500">Total Revenue</p>
            <p className="text-2xl font-bold text-success-600 mt-1">{formatCurrency(totalRevenue)}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <p className="text-xs text-gray-500">Transactions</p>
            <p className="text-2xl font-bold text-primary-800 mt-1">{transactionCount}</p>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-primary-800 mb-4">Daily Sales</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ fontFamily: 'Inter', fontSize: '13px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                />
                <Bar dataKey="total" fill="#4A8B5C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Sale #</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Cashier</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Payment</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Amount</th>
                </tr>
              </thead>
              <tbody>
                {salesList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      No sales data for selected period
                    </td>
                  </tr>
                ) : (
                  salesList.map((s, i) => (
                    <tr key={s.id || i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-3 px-4 text-gray-600">
                        {s.sale_date ? format(new Date(s.sale_date), 'dd MMM yyyy, HH:mm') : '-'}
                      </td>
                      <td className="py-3 px-4 text-primary-800 font-medium">#{s.id || '-'}</td>
                      <td className="py-3 px-4 text-gray-600">{s.user_name || s.cashier || '-'}</td>
                      <td className="py-3 px-4">
                        <span className="capitalize text-gray-600">{s.payment_method || '-'}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-primary-800">
                        {formatCurrency(s.total_amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderInventoryTab = () => {
    const items = data?.products || data?.data || (Array.isArray(data) ? data : []);
    const totalValue = items.reduce((s, i) => s + ((i.current_stock ?? i.stock ?? 0) * (i.cost_price ?? 0)), 0);

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
          <p className="text-xs text-gray-500">Total Inventory Value (at cost)</p>
          <p className="text-2xl font-bold text-primary-800 mt-1">{formatCurrency(totalValue)}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Product</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Category</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Stock</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Min Stock</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Cost Price</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Selling Price</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Stock Value</th>
                  <th className="text-center py-3 px-4 font-semibold text-primary-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400">
                      No inventory data
                    </td>
                  </tr>
                ) : (
                  items.map((item, i) => {
                    const stock = item.current_stock ?? item.stock ?? 0;
                    const minStock = item.min_stock ?? 0;
                    const isLow = stock <= minStock && stock > 0;
                    const isOut = stock === 0;
                    return (
                      <tr key={item.id || i} className="border-b border-gray-50 hover:bg-cream-50">
                        <td className="py-3 px-4 font-medium text-primary-800">{item.name || item.product_name}</td>
                        <td className="py-3 px-4 text-gray-600">{item.category_name || '-'}</td>
                        <td className="py-3 px-4 text-right text-gray-700">{stock}</td>
                        <td className="py-3 px-4 text-right text-gray-500">{minStock}</td>
                        <td className="py-3 px-4 text-right text-gray-600">{formatCurrency(item.cost_price)}</td>
                        <td className="py-3 px-4 text-right text-gray-600">{formatCurrency(item.selling_price)}</td>
                        <td className="py-3 px-4 text-right font-medium text-primary-800">
                          {formatCurrency(stock * (item.cost_price ?? 0))}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              isOut
                                ? 'bg-danger-50 text-danger-600'
                                : isLow
                                ? 'bg-warning-50 text-warning-600'
                                : 'bg-success-50 text-success-600'
                            }`}
                          >
                            {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderExpensesTab = () => {
    const expenses = data?.expenses || data?.data || (Array.isArray(data) ? data : []);
    const byCategory = data?.by_category || data?.category_breakdown || [];
    const totalExpenses = data?.total_expenses ?? data?.totalExpenses ?? expenses.reduce((s, e) => s + (e.amount || 0), 0);

    const pieData = byCategory.map((c, i) => ({
      name: c.category || c.name,
      value: c.total || c.amount || 0,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          {renderDateFilter()}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Category</label>
            <select
              value={expenseCategory}
              onChange={(e) => setExpenseCategory(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 bg-white"
            >
              <option value="">All Categories</option>
              {['Utilities', 'Maintenance', 'Supplies', 'Transportation', 'Rent', 'Salaries', 'Miscellaneous'].map(
                (c) => (
                  <option key={c} value={c}>{c}</option>
                )
              )}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
          <p className="text-xs text-gray-500">Total Expenses</p>
          <p className="text-2xl font-bold text-danger-500 mt-1">{formatCurrency(totalExpenses)}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {pieData.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-semibold text-primary-800 mb-4">By Category</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                    fontSize={11}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ fontFamily: 'Inter', fontSize: '13px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {byCategory.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-semibold text-primary-800 mb-4">Category Breakdown</h3>
              <table className="w-full text-sm">
                <tbody>
                  {byCategory.map((c, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                          />
                          <span className="text-primary-800">{c.category || c.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-primary-800">
                        {formatCurrency(c.total || c.amount || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Category</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Description</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Amount</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      No expense data
                    </td>
                  </tr>
                ) : (
                  expenses.map((e, i) => (
                    <tr key={e.id || i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-3 px-4 text-gray-600">
                        {e.expense_date ? format(new Date(e.expense_date), 'dd MMM yyyy') : '-'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs font-medium">
                          {e.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 max-w-xs truncate">{e.description || '-'}</td>
                      <td className="py-3 px-4 text-right font-medium text-danger-500">
                        {formatCurrency(e.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderPurchasesTab = () => {
    const purchases = data?.purchases || data?.data || (Array.isArray(data) ? data : []);
    const totalPurchases = data?.total_purchases ?? data?.totalPurchases ?? purchases.reduce((s, p) => s + (p.total_amount || 0), 0);

    return (
      <div className="space-y-4">
        {renderDateFilter()}

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
          <p className="text-xs text-gray-500">Total Purchases</p>
          <p className="text-2xl font-bold text-primary-800 mt-1">{formatCurrency(totalPurchases)}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Purchase #</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Recorded By</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Items</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Total</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Notes</th>
                </tr>
              </thead>
              <tbody>
                {purchases.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No purchase data
                    </td>
                  </tr>
                ) : (
                  purchases.map((p, i) => (
                    <tr key={p.id || i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-3 px-4 text-primary-800 font-medium">#{p.id || '-'}</td>
                      <td className="py-3 px-4 text-gray-600">
                        {p.purchase_date ? format(new Date(p.purchase_date), 'dd MMM yyyy') : '-'}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{p.user_name || '-'}</td>
                      <td className="py-3 px-4 text-right text-gray-600">{p.items_count ?? p.item_count ?? '-'}</td>
                      <td className="py-3 px-4 text-right font-medium text-primary-800">
                        {formatCurrency(p.total_amount)}
                      </td>
                      <td className="py-3 px-4 text-gray-500 text-xs max-w-48 truncate">{p.notes || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderTopSellingTab = () => {
    const products = data?.products || data?.data || (Array.isArray(data) ? data : []);

    const chartData = products.slice(0, 10).map((p) => ({
      name: (p.name || p.product_name || '').substring(0, 15),
      quantity: p.total_quantity || p.quantity_sold || 0,
      revenue: p.total_revenue || p.revenue || 0,
    }));

    return (
      <div className="space-y-4">
        <div className="flex items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Show Top</label>
            <select
              value={topLimit}
              onChange={(e) => setTopLimit(Number(e.target.value))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 bg-white"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-primary-800 mb-4">Top Products by Quantity</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#9ca3af" width={120} />
                <Tooltip
                  contentStyle={{ fontFamily: 'Inter', fontSize: '13px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                />
                <Bar dataKey="quantity" fill="#E8852A" radius={[0, 4, 4, 0]} name="Qty Sold" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">#</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Product</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Qty Sold</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      No sales data available
                    </td>
                  </tr>
                ) : (
                  products.map((p, i) => (
                    <tr key={i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-3 px-4 text-gray-500">{i + 1}</td>
                      <td className="py-3 px-4 font-medium text-primary-800">{p.name || p.product_name}</td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        {p.total_quantity || p.quantity_sold || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-success-600">
                        {formatCurrency(p.total_revenue || p.revenue || 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderSlowSellingTab = () => {
    const products = data?.products || data?.data || (Array.isArray(data) ? data : []);

    return (
      <div className="space-y-4">
        <div className="flex items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Show</label>
            <select
              value={topLimit}
              onChange={(e) => setTopLimit(Number(e.target.value))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 bg-white"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">#</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Product</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Category</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Qty Sold</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Current Stock</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No data available
                    </td>
                  </tr>
                ) : (
                  products.map((p, i) => (
                    <tr key={i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-3 px-4 text-gray-500">{i + 1}</td>
                      <td className="py-3 px-4 font-medium text-primary-800">{p.name || p.product_name}</td>
                      <td className="py-3 px-4 text-gray-600">{p.category_name || '-'}</td>
                      <td className="py-3 px-4 text-right text-gray-700">
                        {p.total_quantity || p.quantity_sold || 0}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        {p.current_stock ?? p.stock ?? '-'}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        {formatCurrency(p.total_revenue || p.revenue || 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderProfitLossTab = () => {
    const revenue = data?.revenue ?? data?.total_revenue ?? 0;
    const cost = data?.cost ?? data?.total_cost ?? 0;
    const expenses = data?.expenses ?? data?.total_expenses ?? 0;
    const netProfit = data?.net_profit ?? data?.netProfit ?? (revenue - cost - expenses);
    const chartData = data?.daily || data?.chart_data || [];

    const summaryChartData = [
      { name: 'Revenue', value: revenue, color: '#4A8B5C' },
      { name: 'Cost', value: cost, color: '#C8922A' },
      { name: 'Expenses', value: expenses, color: '#B91C1C' },
      { name: 'Net Profit', value: netProfit, color: netProfit >= 0 ? '#4A8B5C' : '#B91C1C' },
    ];

    return (
      <div className="space-y-4">
        {renderDateFilter()}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <p className="text-xs text-gray-500">Revenue</p>
            <p className="text-xl font-bold text-success-600 mt-1">{formatCurrency(revenue)}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <p className="text-xs text-gray-500">Cost of Goods</p>
            <p className="text-xl font-bold text-warning-600 mt-1">{formatCurrency(cost)}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <p className="text-xs text-gray-500">Expenses</p>
            <p className="text-xl font-bold text-danger-500 mt-1">{formatCurrency(expenses)}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <p className="text-xs text-gray-500">Net Profit/Loss</p>
            <p
              className={`text-xl font-bold mt-1 ${
                netProfit >= 0 ? 'text-success-600' : 'text-danger-500'
              }`}
            >
              {formatCurrency(netProfit)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">Profit & Loss Summary</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={summaryChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ fontFamily: 'Inter', fontSize: '13px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {summaryChartData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {chartData.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-primary-800 mb-4">Daily Trend</h3>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  stroke="#9ca3af"
                  tickFormatter={(val) => {
                    try { return format(new Date(val), 'dd MMM'); } catch { return val; }
                  }}
                />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ fontFamily: 'Inter', fontSize: '13px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#4A8B5C" strokeWidth={2} dot={{ r: 3 }} name="Revenue" />
                <Line type="monotone" dataKey="profit" stroke="#E8852A" strokeWidth={2} dot={{ r: 3 }} name="Profit" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    );
  };

  const renderTabContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-gray-400" size={32} />
        </div>
      );
    }

    switch (activeTab) {
      case 'sales':
        return renderSalesTab();
      case 'inventory':
        return renderInventoryTab();
      case 'expenses':
        return renderExpensesTab();
      case 'purchases':
        return renderPurchasesTab();
      case 'top-selling':
        return renderTopSellingTab();
      case 'slow-selling':
        return renderSlowSellingTab();
      case 'profit-loss':
        return renderProfitLossTab();
      default:
        return null;
    }
  };

  const needsDateFilter = ['sales', 'expenses', 'purchases', 'profit-loss'].includes(activeTab);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary-800">Reports</h1>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-accent-400 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Date filter for tabs that need it */}
      {needsDateFilter && activeTab !== 'expenses' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
          {renderDateFilter()}
        </div>
      )}

      {/* Tab Content */}
      {renderTabContent()}
    </div>
  );
}
