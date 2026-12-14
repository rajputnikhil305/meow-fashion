const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const { cleanString, escapeRegex } = require('../utils/sanitize');

const resolveDateFilter = (range, startDate, endDate) => {
  const now = new Date();
  let start = null;
  let end = null;

  if (range === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (range === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '30d') {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (range === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (range === 'custom' && (startDate || endDate)) {
    if (startDate) start = new Date(startDate);
    if (endDate) {
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }
  }

  if (!start && !end) return {};
  const createdAt = {};
  if (start && !Number.isNaN(start.getTime())) createdAt.$gte = start;
  if (end && !Number.isNaN(end.getTime())) createdAt.$lte = end;
  return Object.keys(createdAt).length > 0 ? { createdAt } : {};
};

exports.getDashboardStats = async (req, res, next) => {
  try {
    const { range = 'all', startDate, endDate } = req.query;
    const dateFilter = resolveDateFilter(range, startDate, endDate);

    const [
      orderAgg,
      totalProducts,
      totalCustomers,
      lowStockProducts,
      monthlySalesRaw,
      ordersByStatusRaw,
      bestCategoriesRaw,
      bestProductsRaw,
      recentOrders,
    ] = await Promise.all([
      Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $eq: ['$paymentStatus', 'Paid - Manually Verified'] }, '$totalAmount', 0],
              },
            },
            pendingOrders: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      '$orderStatus',
                      ['Pending WhatsApp Confirmation', 'Awaiting Customer Response'],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            confirmedOrders: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      '$orderStatus',
                      ['Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            deliveredOrders: {
              $sum: { $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, 1, 0] },
            },
            cancelledOrders: {
              $sum: { $cond: [{ $in: ['$orderStatus', ['Cancelled', 'Rejected']] }, 1, 0] },
            },
          },
        },
      ]),
      Product.countDocuments({ isDraft: false }),
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments({
        isDraft: false,
        $expr: { $lte: [{ $subtract: ['$stock', '$reservedStock'] }, '$lowStockThreshold'] },
      }),
      Order.aggregate([
        { $match: { ...dateFilter, orderStatus: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Order.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...dateFilter, orderStatus: { $ne: 'Cancelled' } } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.product',
            foreignField: '_id',
            as: 'prod',
          },
        },
        { $unwind: { path: '$prod', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'categories',
            localField: 'prod.category',
            foreignField: '_id',
            as: 'cat',
          },
        },
        { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$cat.name', 'Uncategorized'] },
            revenue: { $sum: '$items.lineTotal' },
            units: { $sum: '$items.quantity' },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        { $match: { ...dateFilter, orderStatus: { $ne: 'Cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $first: '$items.name' },
            sku: { $first: '$items.sku' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { unitsSold: -1, revenue: -1 } },
        { $limit: 6 },
      ]),
      Order.find(dateFilter)
        .sort({ createdAt: -1 })
        .limit(6)
        .select('orderNumber customerSnapshot totalAmount orderStatus paymentMethod paymentStatus createdAt'),
    ]);

    const summary = orderAgg[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      pendingOrders: 0,
      confirmedOrders: 0,
      deliveredOrders: 0,
      cancelledOrders: 0,
    };

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySales = monthlySalesRaw.map((m) => ({
      label: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
      revenue: Math.round(m.revenue * 100) / 100,
      orders: m.orders,
    }));

    res.json({
      stats: {
        totalRevenue: Math.round((summary.totalRevenue || 0) * 100) / 100,
        totalOrders: summary.totalOrders || 0,
        totalProducts,
        totalCustomers,
        pendingOrders: summary.pendingOrders || 0,
        confirmedOrders: summary.confirmedOrders || 0,
        deliveredOrders: summary.deliveredOrders || 0,
        cancelledOrders: summary.cancelledOrders || 0,
        lowStockProducts,
      },
      charts: {
        monthlySales,
        ordersOverview: ordersByStatusRaw.map((o) => ({ status: o._id, count: o.count })),
        bestSellingCategories: bestCategoriesRaw.map((c) => ({
          name: c._id,
          revenue: Math.round(c.revenue * 100) / 100,
          units: c.units,
        })),
        bestSellingProducts: bestProductsRaw.map((p) => ({
          name: p.name,
          sku: p.sku,
          unitsSold: p.unitsSold,
          revenue: Math.round(p.revenue * 100) / 100,
        })),
      },
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
};

exports.getCustomers = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const filter = { role: 'customer' };
    if (search) {
      const q = escapeRegex(cleanString(String(search), { maxLength: 80, allowNewlines: false }));
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const customers = await User.find(filter)
      .select('name email phone isActive createdAt')
      .sort({ createdAt: -1 });

    const customerIds = customers.map((c) => c._id);
    const orderStats = await Order.aggregate([
      { $match: { user: { $in: customerIds } } },
      {
        $group: {
          _id: '$user',
          orderCount: { $sum: 1 },
          totalSpent: {
            $sum: { $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalAmount', 0] },
          },
        },
      },
    ]);
    const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

    const enriched = customers.map((c) => {
      const st = statsMap.get(String(c._id)) || { orderCount: 0, totalSpent: 0 };
      return {
        _id: c._id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        isActive: c.isActive,
        createdAt: c.createdAt,
        orderCount: st.orderCount,
        totalSpent: Math.round(st.totalSpent * 100) / 100,
      };
    });

    res.json({ customers: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCustomerDetails = async (req, res, next) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).select(
      'name email phone isActive addresses createdAt'
    );
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }
    const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 });
    res.json({ customer, orders });
  } catch (err) {
    next(err);
  }
};

exports.toggleCustomerStatus = async (req, res, next) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).select(
      'name email phone isActive createdAt'
    );
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }
    customer.isActive = !customer.isActive;
    await customer.save();
    res.json({
      customer,
      message: `Customer account ${customer.isActive ? 'activated' : 'deactivated'}.`,
    });
  } catch (err) {
    next(err);
  }
};

exports.getInventoryOverview = async (req, res, next) => {
  try {
    const [products, logs] = await Promise.all([
      Product.find()
        .populate('category', 'name')
        .select('name sku stock reservedStock lowStockThreshold sellingPrice isActive isDraft images category condition')
        .sort({ stock: 1, updatedAt: -1 }),
      InventoryLog.find()
        .populate('changedBy', 'name role')
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    const lowStock = products.filter((p) => {
      const avail = Math.max(0, p.stock - (p.reservedStock || 0));
      return avail > 0 && avail <= p.lowStockThreshold;
    });
    const outOfStock = products.filter((p) => Math.max(0, p.stock - (p.reservedStock || 0)) <= 0);

    res.json({
      products,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      logs,
    });
  } catch (err) {
    next(err);
  }
};
