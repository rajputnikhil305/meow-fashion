import { useEffect, useState } from 'react';
import { Eye, X, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    api
      .get(`/admin/customers${params}`)
      .then(({ data }) => setCustomers(data.customers || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const viewDetails = async (customerId) => {
    try {
      const { data } = await api.get(`/admin/customers/${customerId}`);
      setSelected(data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleStatus = async (customerId) => {
    try {
      const { data } = await api.patch(`/admin/customers/${customerId}/status`);
      toast.success(data.message);
      load();
      if (selected?.customer?._id === customerId) {
        setSelected((prev) => ({ ...prev, customer: data.customer }));
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Customer Management
          </h1>
          <p className="text-xs text-charcoal/65">
            View registered customers, order counts, and lifetime spending
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="input-boutique pl-10"
            />
          </div>
          <button type="submit" className="btn-secondary px-4 py-2 text-xs">
            Search
          </button>
        </form>
      </div>

      <div className="card-boutique overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream text-xs uppercase text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-charcoal/60">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-charcoal/60">
                    No customers registered yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-cream/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-charcoal">{c.name}</p>
                      <p className="text-xs text-charcoal/60">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{c.phone || '-'}</td>
                    <td className="px-4 py-3 text-xs">
                      {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-medium">{c.orderCount}</td>
                    <td className="px-4 py-3 font-semibold">₹{c.totalSpent}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.isActive
                            ? 'bg-sage/15 text-sage-dark'
                            : 'bg-dusty-pink/20 text-dusty-pink-dark'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => viewDetails(c._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-beige/70 px-3 py-1.5 text-xs font-medium hover:bg-beige"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(c._id)}
                          className="rounded-lg border border-charcoal/15 px-3 py-1.5 text-xs hover:bg-cream"
                        >
                          {c.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-charcoal/10 pb-3">
              <div>
                <h2 className="font-serif text-xl font-bold">{selected.customer?.name}</h2>
                <p className="text-xs text-charcoal/60">{selected.customer?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md p-2 hover:bg-beige"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mb-2 text-xs font-semibold uppercase text-charcoal/60">
              Order History ({selected.orders?.length || 0})
            </h3>
            <div className="space-y-2 text-sm">
              {selected.orders?.length === 0 ? (
                <p className="text-xs text-charcoal/60">No orders placed yet.</p>
              ) : (
                selected.orders.map((ord) => (
                  <div
                    key={ord._id}
                    className="flex items-center justify-between rounded-xl bg-cream px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{ord.orderNumber}</p>
                      <p className="text-charcoal/60">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')} • {ord.orderStatus}
                      </p>
                    </div>
                    <span className="font-bold">₹{ord.totalAmount}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
