import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Search, Loader2, Warehouse, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filterStatus) params.set('status', filterStatus);
      if (filterCategory) params.set('category', filterCategory);
      const res = await api.get(`/inventory?${params.toString()}`);
      setInventory(res.data.inventory || (Array.isArray(res.data) ? res.data : res.data.data || []));
    } catch (err) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus, filterCategory]);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const getStockStatus = (item) => {
    const stock = item.current_stock ?? item.stock ?? 0;
    const min = item.min_stock ?? 0;
    if (stock === 0) return 'out';
    if (stock <= min) return 'low';
    return 'in';
  };

  const getStockBadge = (item) => {
    const status = item.stock_status || getStockStatus(item);
    if (status === 'out' || status === 'out_of_stock') {
      return (
        <span className="bg-danger-50 text-danger-600 px-2 py-1 rounded-full text-xs font-medium">
          Out of Stock
        </span>
      );
    }
    if (status === 'low' || status === 'low_stock') {
      return (
        <span className="bg-warning-50 text-warning-600 px-2 py-1 rounded-full text-xs font-medium">
          Low Stock
        </span>
      );
    }
    return (
      <span className="bg-success-50 text-success-600 px-2 py-1 rounded-full text-xs font-medium">
        In Stock
      </span>
    );
  };

  const getRowBg = (item) => {
    const status = item.stock_status || getStockStatus(item);
    if (status === 'out' || status === 'out_of_stock') return 'bg-danger-50';
    if (status === 'low' || status === 'low_stock') return 'bg-warning-50';
    return '';
  };

  const filteredInventory = inventory.filter((item) => {
    if (search && !item.product_name?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (filterCategory && String(item.category_id || '') !== filterCategory && item.category_name !== filterCategory) {
      return false;
    }
    if (filterStatus) {
      const status = item.stock_status || getStockStatus(item);
      if (filterStatus === 'out' && status !== 'out' && status !== 'out_of_stock') return false;
      if (filterStatus === 'low' && status !== 'low' && status !== 'low_stock') return false;
      if (filterStatus === 'in' && status !== 'in' && status !== 'in_stock') return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary-800">Inventory</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Warehouse size={16} />
          {inventory.length} items total
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 bg-white"
          >
            <option value="">All Status</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-gray-400" size={28} />
          </div>
        ) : filteredInventory.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <AlertTriangle size={40} className="mb-3" />
            <p className="text-sm">No inventory items found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Product</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Category</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">
                    Current Stock
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Min Stock</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">
                    Selling Price
                  </th>
                  <th className="text-center py-3 px-4 font-semibold text-primary-600">
                    Stock Status
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">
                    Last Updated
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.map((item) => (
                  <tr
                    key={item.product_id || item.id}
                    className={`border-b border-gray-50 hover:bg-cream-50 ${getRowBg(item)}`}
                  >
                    <td className="py-3 px-4 font-medium text-primary-800">
                      {item.product_name || item.name}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{item.category_name || '-'}</td>
                    <td className="py-3 px-4 text-right font-medium text-primary-800">
                      {item.current_stock ?? item.stock ?? 0}
                    </td>
                    <td className="py-3 px-4 text-right text-gray-500">{item.min_stock ?? 0}</td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {item.selling_price != null
                        ? 'Rs ' + Number(item.selling_price).toLocaleString('en-PK')
                        : '-'}
                    </td>
                    <td className="py-3 px-4 text-center">{getStockBadge(item)}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {item.updated_at || item.last_updated
                        ? format(new Date(item.updated_at || item.last_updated), 'dd MMM yyyy, HH:mm')
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
