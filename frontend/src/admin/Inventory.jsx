import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, History } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';

export default function Inventory() {
  const [data, setData] = useState({ products: [], logs: [], lowStockCount: 0, outOfStockCount: 0 });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/admin/inventory')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleStockUpdate = async (productId, stock) => {
    try {
      await api.patch(`/admin/products/${productId}/stock`, {
        stock: Number(stock),
        note: 'Updated from Inventory Manager',
      });
      toast.success('Inventory updated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredProducts = (data.products || []).filter((p) => {
    const avail = Math.max(0, p.stock - (p.reservedStock || 0));
    if (filter === 'low') return avail > 0 && avail <= p.lowStockThreshold;
    if (filter === 'out') return avail <= 0;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Inventory Management
          </h1>
          <p className="text-xs text-charcoal/65">
            Track unique 1-piece boutique stock levels, low-stock alerts, and audit history
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium ${
              filter === 'all' ? 'bg-charcoal text-white' : 'bg-white text-charcoal'
            }`}
          >
            All ({data.products.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('low')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium ${
              filter === 'low' ? 'bg-charcoal text-white' : 'bg-white text-charcoal'
            }`}
          >
            Low Stock ({data.lowStockCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('out')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium ${
              filter === 'out' ? 'bg-charcoal text-white' : 'bg-white text-charcoal'
            }`}
          >
            Out of Stock ({data.outOfStockCount})
          </button>
        </div>
      </div>

      <div className="card-boutique overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream text-xs uppercase text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Physical Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-charcoal/60">
                    Loading inventory...
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const img = p.images?.[0];
                  const reserved = p.reservedStock || 0;
                  const avail = Math.max(0, p.stock - reserved);
                  const isOut = avail <= 0;
                  const isLow = avail > 0 && avail <= p.lowStockThreshold;
                  return (
                    <tr key={p._id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {img?.url && (
                            <img
                              src={resolveImageUrl(img.url)}
                              alt={p.name}
                              className="h-10 w-9 rounded object-cover"
                            />
                          )}
                          <span className="font-medium">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3 text-xs">{p.category?.name || '-'}</td>
                      <td className="px-4 py-3 text-xs">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 rounded bg-dusty-pink/20 px-2.5 py-0.5 font-semibold text-dusty-pink-dark">
                            {reserved > 0 ? 'Reserved / Out' : 'Out of Stock'}
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 rounded bg-beige px-2.5 py-0.5 font-semibold text-charcoal">
                            <AlertTriangle className="h-3 w-3 text-dusty-pink-dark" /> Low / Unique Piece
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-sage/15 px-2.5 py-0.5 font-semibold text-sage-dark">
                            <CheckCircle2 className="h-3 w-3" /> In Stock ({avail} avail)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-charcoal/75">
                        {reserved}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.stock}
                          onBlur={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!Number.isNaN(val) && val !== p.stock) {
                              handleStockUpdate(p._id, val);
                            }
                          }}
                          className="w-20 rounded-lg border border-charcoal/15 px-2.5 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inventory Audit History */}
      <div className="card-boutique p-6">
        <h2 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold text-charcoal">
          <History className="h-5 w-5 text-sage-dark" /> Recent Inventory History
        </h2>
        <div className="space-y-2 text-xs">
          {data.logs?.length === 0 ? (
            <p className="text-charcoal/60">No inventory movements recorded yet.</p>
          ) : (
            data.logs.map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream px-4 py-2.5"
              >
                <div>
                  <span className="font-semibold text-charcoal">{log.productName}</span>{' '}
                  <span className="text-charcoal/60">({log.sku})</span>:{' '}
                  <span className="font-medium text-sage-dark">{log.reason}</span>
                  {log.note && <span className="text-charcoal/65"> | {log.note}</span>}
                </div>
                <div className="text-right">
                  <span className="font-semibold">
                    {log.previousStock} → {log.newStock} ({log.change >= 0 ? `+${log.change}` : log.change})
                  </span>
                  <span className="ml-3 text-charcoal/55">
                    {new Date(log.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
