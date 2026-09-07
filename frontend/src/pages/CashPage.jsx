import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Loader2,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  Wallet,
} from 'lucide-react';
import { format } from 'date-fns';

function formatCurrency(amount) {
  if (amount == null) return 'Rs 0';
  return 'Rs ' + Number(amount).toLocaleString('en-PK');
}

export default function CashPage() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('from', dateFrom);
      if (dateTo) params.set('to', dateTo);

      const [transRes, summaryRes] = await Promise.all([
        api.get(`/cash?${params.toString()}`),
        api.get(`/cash/summary?${params.toString()}`),
      ]);

      setTransactions(
        transRes.data.transactions || (Array.isArray(transRes.data) ? transRes.data : transRes.data.data || [])
      );
      setSummary(summaryRes.data);
    } catch (err) {
      toast.error('Failed to load cash data');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary-800">Cash Management</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-success-50">
            <TrendingUp size={22} className="text-success-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-success-600">
              {formatCurrency(summary?.total_in)}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Total Inflow</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-danger-50">
            <TrendingDown size={22} className="text-danger-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-danger-500">
              {formatCurrency(summary?.total_out)}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Total Outflow</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-lg flex items-center justify-center ${
              (summary?.net_movement ?? 0) >= 0 ? 'bg-success-50' : 'bg-danger-50'
            }`}
          >
            <ArrowRightLeft
              size={22}
              className={(summary?.net_movement ?? 0) >= 0 ? 'text-success-600' : 'text-danger-500'}
            />
          </div>
          <div>
            <p
              className={`text-2xl font-bold ${
                (summary?.net_movement ?? 0) >= 0 ? 'text-success-600' : 'text-danger-500'
              }`}
            >
              {formatCurrency(summary?.net_movement)}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Net Movement</p>
          </div>
        </div>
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

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-gray-400" size={28} />
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Wallet size={40} className="mb-3" />
            <p className="text-sm">No cash transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Date/Time</th>
                  <th className="text-center py-3 px-4 font-semibold text-primary-600">Type</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">
                    Description
                  </th>
                  <th className="text-right py-3 px-4 font-semibold text-primary-600">Amount</th>
                  <th className="text-left py-3 px-4 font-semibold text-primary-600">Reference</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-gray-50 hover:bg-cream-50">
                    <td className="py-3 px-4 text-gray-600 text-xs">
                      {tx.transaction_date
                        ? format(new Date(tx.transaction_date), 'dd MMM yyyy, HH:mm')
                        : '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          tx.type === 'in' || tx.type === 'In' || tx.type === 'inflow'
                            ? 'bg-success-50 text-success-600'
                            : 'bg-danger-50 text-danger-600'
                        }`}
                      >
                        {tx.type === 'in' || tx.type === 'In' || tx.type === 'inflow'
                          ? 'In'
                          : 'Out'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{tx.description || '-'}</td>
                    <td
                      className={`py-3 px-4 text-right font-medium ${
                        tx.type === 'in' || tx.type === 'In' || tx.type === 'inflow'
                          ? 'text-success-600'
                          : 'text-danger-500'
                      }`}
                    >
                      {tx.type === 'in' || tx.type === 'In' || tx.type === 'inflow' ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {tx.reference_type
                        ? `${tx.reference_type}${tx.reference_id ? ' #' + tx.reference_id : ''}`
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
