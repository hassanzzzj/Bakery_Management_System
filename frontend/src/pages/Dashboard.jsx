import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  DollarSign,
  TrendingDown,
  Package,
  AlertTriangle,
  ArrowRightLeft,
  Loader2,
  ShoppingBag,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

function formatCurrency(amount) {
  if (amount == null) return 'Rs 0';
  return 'Rs ' + Number(amount).toLocaleString('en-PK');
}

function KPICard({ icon: Icon, label, value, colorClass, bgClass }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${bgClass}`}>
        <Icon size={22} className={colorClass} />
      </div>
      <div>
        <p className="text-2xl font-bold text-primary-800">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-gray-200 animate-pulse"></div>
      <div className="flex-1 space-y-2">
        <div className="h-6 w-24 bg-gray-200 animate-pulse rounded"></div>
        <div className="h-3 w-32 bg-gray-100 animate-pulse rounded"></div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 h-80 flex items-center justify-center">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 h-80 flex items-center justify-center">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Failed to load dashboard. Please refresh.</p>
      </div>
    );
  }

  const salesData = (data.salesData || []).map((d) => ({
    ...d,
    name: d.date ? new Date(d.date).toLocaleDateString('en-PK', { weekday: 'short' }) : d.day || '',
  }));

  const expenseData = (data.expenseData || []).map((d) => ({
    ...d,
    name: d.date ? new Date(d.date).toLocaleDateString('en-PK', { weekday: 'short' }) : d.day || '',
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard
          icon={DollarSign}
          label="Today's Sales"
          value={formatCurrency(data.todaySales)}
          colorClass="text-success-600"
          bgClass="bg-success-50"
        />
        <KPICard
          icon={TrendingDown}
          label="Today's Expenses"
          value={formatCurrency(data.todayExpenses)}
          colorClass="text-danger-500"
          bgClass="bg-danger-50"
        />
        <KPICard
          icon={Package}
          label="Total Products"
          value={data.totalProducts ?? 0}
          colorClass="text-primary-500"
          bgClass="bg-primary-50"
        />
        <KPICard
          icon={AlertTriangle}
          label="Low Stock Items"
          value={data.lowStockCount ?? 0}
          colorClass="text-warning-600"
          bgClass="bg-warning-50"
        />
        <KPICard
          icon={ArrowRightLeft}
          label="Today's Transactions"
          value={data.todayTransactions ?? 0}
          colorClass="text-accent-500"
          bgClass="bg-accent-50"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">Sales Trend (Last 7 Days)</h3>
          {salesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{
                    fontFamily: 'Inter',
                    fontSize: '13px',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                  }}
                  formatter={(value) => [formatCurrency(value), 'Sales']}
                />
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="#4A8B5C"
                  strokeWidth={2}
                  dot={{ fill: '#4A8B5C', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-gray-400 text-sm">
              No sales data available
            </div>
          )}
        </div>

        {/* Expenses Trend */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">
            Expenses Trend (Last 7 Days)
          </h3>
          {expenseData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={expenseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{
                    fontFamily: 'Inter',
                    fontSize: '13px',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                  }}
                  formatter={(value) => [formatCurrency(value), 'Expenses']}
                />
                <Bar dataKey="expenses" fill="#B91C1C" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-gray-400 text-sm">
              No expense data available
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Selling Products */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">Top Selling Products</h3>
          {data.topProducts && data.topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 font-semibold text-primary-600 text-xs">
                      #
                    </th>
                    <th className="text-left py-2 px-3 font-semibold text-primary-600 text-xs">
                      Product
                    </th>
                    <th className="text-right py-2 px-3 font-semibold text-primary-600 text-xs">
                      Qty Sold
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.map((p, i) => (
                    <tr key={p.id || p.name || i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-2.5 px-3 text-gray-500">{i + 1}</td>
                      <td className="py-2.5 px-3 text-primary-800 font-medium">{p.name}</td>
                      <td className="py-2.5 px-3 text-right text-gray-600">
                        {p.total_sold || p.total_quantity || p.quantity_sold || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center py-8">No sales data yet</p>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">Low Stock Alert</h3>
          {data.lowStockItems && data.lowStockItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 font-semibold text-primary-600 text-xs">
                      Product
                    </th>
                    <th className="text-right py-2 px-3 font-semibold text-primary-600 text-xs">
                      Stock
                    </th>
                    <th className="text-right py-2 px-3 font-semibold text-primary-600 text-xs">
                      Min
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.lowStockItems.map((item, i) => (
                    <tr key={item.id || item.name || i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-2.5 px-3 text-primary-800 font-medium">{item.name || item.product_name}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            (item.current_stock ?? item.stock ?? 0) === 0
                              ? 'bg-danger-50 text-danger-600'
                              : 'bg-warning-50 text-warning-600'
                          }`}
                        >
                          {item.current_stock ?? item.stock ?? 0}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">
                        {item.min_stock}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center py-8">All items are well stocked</p>
          )}
        </div>

        {/* Recent Sales */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">Recent Sales</h3>
          {data.recentSales && data.recentSales.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 font-semibold text-primary-600 text-xs">
                      Time
                    </th>
                    <th className="text-left py-2 px-3 font-semibold text-primary-600 text-xs">
                      Items
                    </th>
                    <th className="text-right py-2 px-3 font-semibold text-primary-600 text-xs">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentSales.map((sale, i) => (
                    <tr key={sale.id || i} className="border-b border-gray-50 hover:bg-cream-50">
                      <td className="py-2.5 px-3 text-gray-500 text-xs">
                        {sale.sale_date
                          ? new Date(sale.sale_date).toLocaleTimeString('en-PK', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-primary-800">
                        <span className="flex items-center gap-1">
                          <ShoppingBag size={14} className="text-gray-400" />
                          {sale.items_count || sale.item_count || '-'} items
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-success-600 font-medium">
                        {formatCurrency(sale.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center py-8">No recent sales</p>
          )}
        </div>
      </div>
    </div>
  );
}
