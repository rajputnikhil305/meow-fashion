import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Shirt,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import api from '../services/api';

const DATE_RANGES = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'custom', label: 'Custom Range' },
];

export default function Dashboard() {
  const [range, setRange] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ range });
    if (range === 'custom') {
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
    }

    api
      .get(`/admin/dashboard?${params.toString()}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range, startDate, endDate]);

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const recentOrders = data?.recentOrders || [];

  const statCards = [
    { label: 'Verified Revenue', value: `₹${stats.totalRevenue ?? 0}`, icon: IndianRupee, tone: 'bg-sage/15 text-sage-dark' },
    { label: 'Total Orders', value: stats.totalOrders ?? 0, icon: ShoppingBag, tone: 'bg-beige text-charcoal' },
    { label: 'Pending WhatsApp', value: stats.pendingOrders ?? 0, icon: Clock, tone: 'bg-dusty-pink/15 text-dusty-pink-dark' },
    { label: 'Confirmed Orders', value: stats.confirmedOrders ?? 0, icon: CheckCircle2, tone: 'bg-sage/15 text-sage-dark' },
    { label: 'Total Products', value: stats.totalProducts ?? 0, icon: Shirt, tone: 'bg-cream text-charcoal' },
    { label: 'Total Customers', value: stats.totalCustomers ?? 0, icon: Users, tone: 'bg-sage/15 text-sage-dark' },
    { label: 'Delivered Orders', value: stats.deliveredOrders ?? 0, icon: CheckCircle2, tone: 'bg-sage/15 text-sage-dark' },
    { label: 'Low Stock Items', value: stats.lowStockProducts ?? 0, icon: AlertTriangle, tone: 'bg-dusty-pink/20 text-dusty-pink-dark' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal sm:text-3xl">
            Dashboard Overview
          </h1>
          <p className="text-xs text-charcoal/65">
            Live metrics from your store orders, products, and customers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DATE_RANGES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setRange(item.key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                range === item.key
                  ? 'bg-charcoal text-white'
                  : 'border border-charcoal/15 bg-white text-charcoal hover:bg-beige/50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {range === 'custom' && (
        <div className="card-boutique flex flex-wrap items-center gap-3 p-4 text-xs">
          <label className="font-medium">From:</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-boutique w-auto"
          />
          <label className="font-medium">To:</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-boutique w-auto"
          />
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="card-boutique flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-charcoal/60">{card.label}</p>
              {loading ? (
                <div className="skeleton-shimmer mt-1 h-7 w-16 rounded" />
              ) : (
                <p className="mt-1 font-serif text-2xl font-bold text-charcoal">
                  {card.value}
                </p>
              )}
            </div>
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.tone}`}>
              <card.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-boutique p-6">
          <h2 className="mb-4 font-serif text-lg font-semibold text-charcoal">
            Monthly Sales &amp; Revenue Analytics
          </h2>
          {charts.monthlySales?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.monthlySales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9DED0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#82958A"
                    fill="#82958A"
                    fillOpacity={0.25}
                    name="Revenue (₹)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-charcoal/60">
              No completed sales data for this period yet.
            </p>
          )}
        </div>

        <div className="card-boutique p-6">
          <h2 className="mb-4 font-serif text-lg font-semibold text-charcoal">
            Orders Overview by Status
          </h2>
          {charts.ordersOverview?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.ordersOverview}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9DED0" />
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#C99A9A" radius={[8, 8, 0, 0]} name="Orders" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-charcoal/60">
              No orders recorded in this period yet.
            </p>
          )}
        </div>
      </div>

      {/* Best Categories & Best Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-boutique p-6">
          <h2 className="mb-4 font-serif text-lg font-semibold text-charcoal">
            Best-Selling Categories
          </h2>
          {charts.bestSellingCategories?.length ? (
            <div className="space-y-3 text-sm">
              {charts.bestSellingCategories.map((cat) => (
                <div
                  key={cat.name}
                  className="flex items-center justify-between rounded-xl bg-cream px-4 py-2.5"
                >
                  <span className="font-medium">{cat.name}</span>
                  <span className="text-xs text-charcoal/70">
                    {cat.units} sold • <strong>₹{cat.revenue}</strong>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-charcoal/60">No category sales data yet.</p>
          )}
        </div>

        <div className="card-boutique p-6">
          <h2 className="mb-4 font-serif text-lg font-semibold text-charcoal">
            Best-Selling Products
          </h2>
          {charts.bestSellingProducts?.length ? (
            <div className="space-y-3 text-sm">
              {charts.bestSellingProducts.map((prod) => (
                <div
                  key={prod.sku}
                  className="flex items-center justify-between rounded-xl bg-cream px-4 py-2.5"
                >
                  <div>
                    <p className="font-medium">{prod.name}</p>
                    <p className="text-[11px] text-charcoal/55">{prod.sku}</p>
                  </div>
                  <span className="text-xs text-charcoal/75">
                    {prod.unitsSold} unit(s) • <strong>₹{prod.revenue}</strong>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-charcoal/60">No product sales data yet.</p>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card-boutique overflow-hidden p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-charcoal">
            Recent Orders
          </h2>
          <Link to="/kriti/admin/whatsapp-orders" className="text-xs font-medium text-sage-dark underline">
            Manage WhatsApp Orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="text-xs text-charcoal/60">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/10 text-xs uppercase text-charcoal/60">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {recentOrders.map((ord) => (
                  <tr key={ord._id}>
                    <td className="py-3 pr-4 font-medium">{ord.orderNumber}</td>
                    <td className="py-3 pr-4">{ord.customerSnapshot?.name}</td>
                    <td className="py-3 pr-4 font-semibold">₹{ord.totalAmount}</td>
                    <td className="py-3 pr-4 text-xs">
                      {ord.paymentMethod} ({ord.paymentStatus})
                    </td>
                    <td className="py-3">
                      <span className="rounded bg-cream px-2.5 py-1 text-xs font-medium">
                        {ord.orderStatus}
                      </span>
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
