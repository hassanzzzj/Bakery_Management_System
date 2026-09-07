import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  X,
  Loader2,
  ShoppingCart,
  Trash2,
  Eye,
} from 'lucide-react';
import { format } from 'date-fns';

function formatCurrency(amount) {
  if (amount == null) return 'Rs 0';
  return 'Rs ' + Number(amount).toLocaleString('en-PK');
}

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModal, setViewModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Purchase form state
  const [purchaseItems, setPurchaseItems] = useState([]);
  const [notes, setNotes] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const fetchPurchases = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('from', dateFrom);
      if (dateTo) params.set('to', dateTo);
      const res = await api.get(`/purchases?${params.toString()}`);
      setPurchases(res.data.purchases || (Array.isArray(res.data) ? res.data : res.data.data || []));
    } catch (err) {
      toast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products?status=active');
      const list = Array.isArray(res.data) ? res.data : res.data.products || res.data.data || [];
      setProducts(list);
    } catch (err) {
      // silent
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const openAddModal = () => {
    setPurchaseItems([]);
    setNotes('');
    setSelectedProduct('');
    setQuantity('');
    setUnitCost('');
    setProductSearch('');
    setModalOpen(true);
  };

  const addItem = () => {
    if (!selectedProduct) {
      toast.error('Please select a product');
      return;
    }
    if (!quantity || Number(quantity) <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }
    if (!unitCost || Number(unitCost) < 0) {
      toast.error('Please enter a valid unit cost');
      return;
    }

    const product = products.find((p) => String(p.id) === String(selectedProduct));
    if (!product) return;

    const existing = purchaseItems.find((i) => i.product_id === product.id);
    if (existing) {
      setPurchaseItems(
        purchaseItems.map((i) =>
          i.product_id === product.id
            ? {
                ...i,
                quantity: i.quantity + Number(quantity),
                unit_cost: Number(unitCost),
              }
            : i
        )
      );
    } else {
      setPurchaseItems([
        ...purchaseItems,
        {
          product_id: product.id,
          product_name: product.name,
          quantity: Number(quantity),
          unit_cost: Number(unitCost),
        },
      ]);
    }

    setSelectedProduct('');
    setQuantity('');
    setUnitCost('');
    setProductSearch('');
  };

  const removeItem = (productId) => {
    setPurchaseItems(purchaseItems.filter((i) => i.product_id !== productId));
  };

  const runningTotal = purchaseItems.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);

  const handleSubmit = async () => {
    if (purchaseItems.length === 0) {
      toast.error('Please add at least one item');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/purchases', {
        items: purchaseItems.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_cost: i.unit_cost,
        })),
        notes: notes.trim() || null,
      });
      toast.success('Purchase recorded successfully');
      setModalOpen(false);
      fetchPurchases();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to record purchase');
    } finally {
      setSubmitting(false);
    }
  };

  const viewPurchase = async (purchase) => {
    try {
      const res = await api.get(`/purchases/${purchase.id}`);
      setViewModal(res.data);
    } catch (err) {
      toast.error('Failed to load purchase details');
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-xl font-bold text-primary-800">Purchases</h1>
        <button
          onClick={openAddModal}
          className="bg-accent-400 hover:bg-accent-500 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 text-sm"
        >
          <Plus size={16} />
          New Purchase
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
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
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-gray-400" size={28} />
          </div>
        ) : purchases.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <ShoppingCart size={40} className="mb-3" />
            <p className="text-sm">No purchases found</p>
            <button
              onClick={openAddModal}
              className="mt-3 text-accent-500 hover:text-accent-600 text-sm font-medium"
            >
              Record your first purchase
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">
                    Purchase #
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Date</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">
                    Items Count
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">
                    Total Amount
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">
                    Recorded By
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Notes</th>
                  <th className="text-center py-3 px-4 font-semibold text-primary-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p, i) => (
                  <tr key={p.id} className="border-b border-gray-50 hover:bg-cream-50">
                    <td className="py-3 px-4 font-medium text-primary-800">
                      #{p.id || i + 1}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {p.purchase_date
                        ? format(new Date(p.purchase_date), 'dd MMM yyyy')
                        : '-'}
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {p.items_count ?? p.item_count ?? '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-primary-800">
                      {formatCurrency(p.total_amount)}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{p.user_name || '-'}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs max-w-48 truncate">
                      {p.notes || '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => viewPurchase(p)}
                        className="p-1.5 text-gray-500 hover:text-accent-500 hover:bg-accent-50 rounded transition-colors"
                        title="View Details"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Purchase Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-primary-800">New Purchase</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-5">
              {/* Add item form */}
              <div className="bg-cream-50 rounded-lg p-4 space-y-3">
                <h4 className="text-sm font-semibold text-primary-700">Add Item</h4>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-5 relative">
                    <label className="block text-xs text-gray-500 mb-1">Product</label>
                    <input
                      type="text"
                      placeholder="Search product..."
                      value={productSearch}
                      onChange={(e) => {
                        setProductSearch(e.target.value);
                        setSelectedProduct('');
                      }}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
                    />
                    {productSearch && !selectedProduct && (
                      <div className="absolute z-10 mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 max-h-40 overflow-y-auto">
                        {filteredProducts.length === 0 ? (
                          <p className="p-2 text-sm text-gray-400">No products found</p>
                        ) : (
                          filteredProducts.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSelectedProduct(String(p.id));
                                setProductSearch(p.name);
                              }}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-cream-50 transition-colors"
                            >
                              {p.name}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs text-gray-500 mb-1">Quantity</label>
                    <input
                      type="number"
                      placeholder="0"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs text-gray-500 mb-1">Unit Cost (Rs)</label>
                    <input
                      type="number"
                      placeholder="0"
                      min="0"
                      step="0.01"
                      value={unitCost}
                      onChange={(e) => setUnitCost(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
                    />
                  </div>
                  <div className="sm:col-span-1 flex items-end">
                    <button
                      type="button"
                      onClick={addItem}
                      className="bg-accent-400 hover:bg-accent-500 text-white p-2 rounded-lg transition-colors"
                      title="Add Item"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Items list */}
              {purchaseItems.length > 0 ? (
                <div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-3 text-xs font-semibold text-primary-600">
                          Product
                        </th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-primary-600">
                          Qty
                        </th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-primary-600">
                          Unit Cost
                        </th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-primary-600">
                          Subtotal
                        </th>
                        <th className="py-2 px-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchaseItems.map((item) => (
                        <tr key={item.product_id} className="border-b border-gray-50">
                          <td className="py-2 px-3 text-primary-800">{item.product_name}</td>
                          <td className="py-2 px-3 text-right text-gray-600">{item.quantity}</td>
                          <td className="py-2 px-3 text-right text-gray-600">
                            {formatCurrency(item.unit_cost)}
                          </td>
                          <td className="py-2 px-3 text-right font-medium text-primary-800">
                            {formatCurrency(item.quantity * item.unit_cost)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              onClick={() => removeItem(item.product_id)}
                              className="text-gray-400 hover:text-danger-500 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-gray-200">
                        <td colSpan={3} className="py-2 px-3 text-right font-semibold text-primary-800">
                          Total:
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-primary-800">
                          {formatCurrency(runningTotal)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <p className="text-center text-gray-400 text-sm py-4">No items added yet</p>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes..."
                  rows={2}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 resize-none"
                />
              </div>

              {/* Submit */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="bg-primary-50 hover:bg-primary-100 text-primary-700 px-4 py-2 rounded-lg font-medium text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting || purchaseItems.length === 0}
                  className="bg-accent-400 hover:bg-accent-500 text-white px-6 py-2 rounded-lg font-medium text-sm transition-colors flex items-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  Record Purchase
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Purchase Modal */}
      {viewModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewModal(null);
          }}
        >
          <div className="bg-white rounded-lg shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-primary-800">
                Purchase #{viewModal.id || ''}
              </h3>
              <button
                onClick={() => setViewModal(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Date:</span>
                <span className="text-primary-800 font-medium">
                  {viewModal.purchase_date
                    ? format(new Date(viewModal.purchase_date), 'dd MMM yyyy, HH:mm')
                    : '-'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Recorded By:</span>
                <span className="text-primary-800">{viewModal.user_name || '-'}</span>
              </div>
              {viewModal.notes && (
                <div className="text-sm">
                  <span className="text-gray-500">Notes:</span>
                  <p className="text-primary-800 mt-1">{viewModal.notes}</p>
                </div>
              )}
              <div>
                <h4 className="text-sm font-semibold text-primary-700 mb-2">Items</h4>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 text-xs font-semibold text-primary-600">
                        Product
                      </th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-primary-600">
                        Qty
                      </th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-primary-600">
                        Unit Cost
                      </th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-primary-600">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewModal.items || []).map((item, i) => (
                      <tr key={i} className="border-b border-gray-50">
                        <td className="py-2 px-3 text-primary-800">
                          {item.product_name || item.name}
                        </td>
                        <td className="py-2 px-3 text-right text-gray-600">{item.quantity}</td>
                        <td className="py-2 px-3 text-right text-gray-600">
                          {formatCurrency(item.unit_cost)}
                        </td>
                        <td className="py-2 px-3 text-right font-medium text-primary-800">
                          {formatCurrency(item.quantity * item.unit_cost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-gray-200">
                      <td colSpan={3} className="py-2 px-3 text-right font-semibold text-primary-800">
                        Total:
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-primary-800">
                        {formatCurrency(viewModal.total_amount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
