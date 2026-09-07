import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  X,
  Loader2,
  ShoppingBag,
  Printer,
} from 'lucide-react';
import { format } from 'date-fns';

function formatCurrency(amount) {
  if (amount == null) return 'Rs 0';
  return 'Rs ' + Number(amount).toLocaleString('en-PK');
}

export default function SalesPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [submitting, setSubmitting] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const searchRef = useRef(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('status', 'active');
      if (search) params.set('search', search);
      const res = await api.get(`/products?${params.toString()}`);
      const list = Array.isArray(res.data) ? res.data : res.data.products || res.data.data || [];
      setProducts(list);
    } catch (err) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const debounce = setTimeout(fetchProducts, 200);
    return () => clearTimeout(debounce);
  }, [fetchProducts]);

  const addToCart = (product) => {
    if ((product.current_stock ?? 0) <= 0) {
      toast.error(`${product.name} is out of stock`);
      return;
    }
    const existing = cart.find((i) => i.product_id === product.id);
    if (existing) {
      if (existing.quantity >= (product.current_stock ?? 0)) {
        toast.error(`Cannot add more than available stock (${product.current_stock})`);
        return;
      }
      setCart(
        cart.map((i) =>
          i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      );
    } else {
      setCart([
        ...cart,
        {
          product_id: product.id,
          name: product.name,
          selling_price: product.selling_price,
          quantity: 1,
          max_stock: product.current_stock ?? 0,
        },
      ]);
    }
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product_id !== productId) return item;
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > item.max_stock) {
            toast.error(`Max available stock is ${item.max_stock}`);
            return item;
          }
          return { ...item, quantity: newQty };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((i) => i.product_id !== productId));
  };

  const cartSubtotal = cart.reduce((sum, i) => sum + i.selling_price * i.quantity, 0);
  const cartTotal = cartSubtotal;
  const cartItemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const completeSale = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/sales', {
        items: cart.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
        })),
        payment_method: paymentMethod,
      });
      toast.success('Sale completed successfully!');
      setReceiptData(res.data);
      setCart([]);
      setSearch('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to complete sale');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 xl:gap-6 h-[calc(100vh-8rem)]">
      {/* Left Panel - Product Grid */}
      <div className="flex-[3] flex flex-col min-w-0">
        {/* Search */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-3 mb-4">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search products by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
              autoFocus
            />
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="animate-spin text-gray-400" size={28} />
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <ShoppingBag size={40} className="mb-3" />
              <p className="text-sm">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 xl:gap-4">
              {products.map((product) => {
                const inCart = cart.find((i) => i.product_id === product.id);
                const stock = product.current_stock ?? 0;
                const isOut = stock <= 0;
                return (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    disabled={isOut}
                    className={`bg-white rounded-lg shadow-sm border text-left p-3 transition-all ${
                      isOut
                        ? 'opacity-50 cursor-not-allowed border-gray-100'
                        : inCart
                        ? 'border-accent-300 ring-1 ring-accent-200 hover:shadow-md'
                        : 'border-gray-100 hover:border-accent-200 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <p className="text-sm font-medium text-primary-800 truncate flex-1">
                        {product.name}
                      </p>
                      {inCart && (
                        <span className="ml-1 bg-accent-400 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0">
                          {inCart.quantity}
                        </span>
                      )}
                    </div>
                    <p className="text-base font-bold text-accent-500 mt-1">
                      {formatCurrency(product.selling_price)}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        isOut ? 'text-danger-500' : stock <= (product.min_stock ?? 0) ? 'text-warning-600' : 'text-gray-400'
                      }`}
                    >
                      {isOut ? 'Out of stock' : `Stock: ${stock}`}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Cart */}
      <div className="flex-[2] flex flex-col bg-white rounded-lg shadow-sm border border-gray-100 min-w-80 max-w-md lg:max-w-lg xl:max-w-xl 2xl:max-w-2xl">
        {/* Cart Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-primary-800 flex items-center gap-2">
              <ShoppingBag size={18} />
              Current Sale
            </h2>
            {cart.length > 0 && (
              <span className="text-xs text-gray-500">{cartItemCount} items</span>
            )}
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <ShoppingBag size={36} className="mb-2" />
              <p className="text-sm">Cart is empty</p>
              <p className="text-xs mt-1">Click products to add them</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.product_id}
                  className="flex items-center gap-3 bg-cream-50 rounded-lg p-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-primary-800 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">{formatCurrency(item.selling_price)} each</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateQuantity(item.product_id, -1)}
                      className="w-7 h-7 rounded-md bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold text-primary-800">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product_id, 1)}
                      className="w-7 h-7 rounded-md bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <div className="text-right min-w-16">
                    <p className="text-sm font-semibold text-primary-800">
                      {formatCurrency(item.selling_price * item.quantity)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product_id)}
                    className="text-gray-400 hover:text-danger-500 transition-colors p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Footer */}
        <div className="border-t border-gray-200 p-4 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>
            <span className="text-primary-800">{formatCurrency(cartSubtotal)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-lg font-bold text-primary-800">Total</span>
            <span className="text-xl font-bold text-accent-500">{formatCurrency(cartTotal)}</span>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400 bg-white"
            >
              <option value="cash">Cash</option>
            </select>
          </div>
          <button
            onClick={completeSale}
            disabled={submitting || cart.length === 0}
            className="w-full bg-accent-400 hover:bg-accent-500 text-white py-3 rounded-lg font-semibold text-base transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <ShoppingBag size={18} />
                Complete Sale
              </>
            )}
          </button>
        </div>
      </div>

      {/* Receipt Modal */}
      {receiptData && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReceiptData(null);
          }}
        >
          <div className="print-receipt bg-white rounded-lg shadow-lg w-full max-w-sm max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 no-print">
              <h3 className="text-base font-semibold text-primary-800">Receipt</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintReceipt}
                  className="text-gray-500 hover:text-accent-500 transition-colors p-1"
                  title="Print Receipt"
                >
                  <Printer size={18} />
                </button>
                <button
                  onClick={() => setReceiptData(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-6">
              {/* Receipt Content */}
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold text-primary-800">ALI BAKERY</h2>
                <p className="text-xs text-gray-500">Management System</p>
              </div>
              <div className="border-t border-dashed border-gray-300 pt-3 mb-3 space-y-1">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Sale #{receiptData.id || ''}</span>
                  <span>
                    {receiptData.sale_date
                      ? format(new Date(receiptData.sale_date), 'dd MMM yyyy, HH:mm')
                      : format(new Date(), 'dd MMM yyyy, HH:mm')}
                  </span>
                </div>
              </div>
              <table className="w-full text-xs mb-3">
                <thead>
                  <tr className="border-b border-dashed border-gray-300">
                    <th className="text-left py-1 font-semibold text-primary-600">Item</th>
                    <th className="text-right py-1 font-semibold text-primary-600">Qty</th>
                    <th className="text-right py-1 font-semibold text-primary-600">Price</th>
                    <th className="text-right py-1 font-semibold text-primary-600">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(receiptData.items || []).map((item, i) => (
                    <tr key={i} className="border-b border-dashed border-gray-100">
                      <td className="py-1.5 text-primary-800">{item.product_name || item.name}</td>
                      <td className="py-1.5 text-right text-gray-600">{item.quantity}</td>
                      <td className="py-1.5 text-right text-gray-600">
                        {formatCurrency(item.unit_price || item.selling_price)}
                      </td>
                      <td className="py-1.5 text-right font-medium text-primary-800">
                        {formatCurrency(item.subtotal || (item.quantity * (item.unit_price || item.selling_price)))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-dashed border-gray-300 pt-3">
                <div className="flex justify-between text-base font-bold text-primary-800">
                  <span>Total</span>
                  <span>{formatCurrency(receiptData.total_amount)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Payment</span>
                  <span className="capitalize">{receiptData.payment_method || paymentMethod}</span>
                </div>
              </div>
              <div className="text-center mt-6 pt-4 border-t border-dashed border-gray-300">
                <p className="text-sm text-gray-600">Thank you for your purchase!</p>
                <p className="text-xs text-gray-400 mt-1">ALI BAKERY</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
