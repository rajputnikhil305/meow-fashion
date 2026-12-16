import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, Power, Search, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { TableSkeleton } from '../components/common/SkeletonLoaders';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [bulkBusy, setBulkBusy] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ sort, page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (status) params.set('status', status);
      const { data } = await api.get(`/admin/products?${params.toString()}`);
      setProducts(data.products || []);
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/admin/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, status, sort, page]);

  const handleToggleStatus = async (product) => {
    try {
      const { data } = await api.patch(`/admin/products/${product._id}/status`, {
        isActive: !product.isActive,
        publish: true,
      });
      toast.success(data.message);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickStock = async (product, nextStock) => {
    try {
      await api.patch(`/admin/products/${product._id}/stock`, { stock: nextStock });
      toast.success('Stock updated');
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickPricing = async (
    product,
    nextSelling,
    nextOriginal,
    nextVerified = true
  ) => {
    try {
      await api.patch(`/admin/products/${product._id}/pricing`, {
        sellingPrice: nextSelling,
        originalPrice: nextOriginal,
        originalPriceVerified: nextVerified,
      });
      toast.success('Pricing updated');
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await api.delete(`/admin/products/${product._id}`);
      toast.success('Product deleted');
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSeedDemoProducts = async () => {
    setBulkBusy(true);
    try {
      const { data } = await api.post('/admin/products/seed-demo');
      toast.success(data.message || 'Demo products loaded');
      setPage(1);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDeleteDemoProducts = async () => {
    if (
      !window.confirm(
        'Remove all Demo Inventory products? Your own real store products will NOT be deleted.'
      )
    ) {
      return;
    }
    setBulkBusy(true);
    try {
      const { data } = await api.delete('/admin/products/demo');
      toast.success(data.message || 'Demo products deleted');
      setPage(1);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Manage All Products ({pagination.total})
          </h1>
          <p className="text-xs text-charcoal/65">
            Active products appear automatically on the customer storefront. Edit or delete demo items anytime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bulkBusy}
            onClick={handleSeedDemoProducts}
            className="btn-sage text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load 16 Demo Products
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={handleDeleteDemoProducts}
            className="btn-secondary text-xs text-dusty-pink-dark"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All Demo Products
          </button>
          <Link to="/kriti/admin/products/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Add New Product
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card-boutique flex flex-wrap items-center gap-3 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadProducts();
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, or brand..."
              className="input-boutique pl-10"
            />
          </div>
          <button type="submit" className="btn-secondary px-4 py-2 text-xs">
            Search
          </button>
        </form>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="input-boutique w-auto"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input-boutique w-auto"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="draft">Drafts</option>
          <option value="demo">Demo Inventory</option>
          <option value="real">Real Store Products</option>
          <option value="low-stock">Low Stock</option>
          <option value="out-of-stock">Out of Stock</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="input-boutique w-auto"
        >
          <option value="newest">Newest First</option>
          <option value="price_asc">Price Low–High</option>
          <option value="price_desc">Price High–Low</option>
          <option value="stock_asc">Lowest Stock</option>
        </select>
      </div>

      {/* Table */}
      <div className="card-boutique overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream text-xs uppercase text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price / Original</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {loading ? (
                <tr>
                  <td colSpan={8}>
                    <TableSkeleton rows={6} cols={8} />
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-xs text-charcoal/60">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((prod) => {
                  const mainImg = prod.images?.find((i) => i.isMain) || prod.images?.[0];
                  return (
                    <tr key={prod._id} className="hover:bg-cream/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {mainImg?.url && (
                            <img
                              src={resolveImageUrl(mainImg.url)}
                              alt={prod.name}
                              className="h-12 w-10 rounded-lg object-cover"
                            />
                          )}
                          <div>
                            <p className="font-medium text-charcoal">{prod.name}</p>
                            {prod.isDemo && (
                              <span className="rounded bg-beige px-1.5 py-0.5 text-[10px] text-charcoal/70">
                                Demo Inventory
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-charcoal/75">
                        {prod.sku}
                      </td>
                      <td className="px-4 py-3 text-xs">{prod.category?.name || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-charcoal/60">Sell ₹</span>
                            <input
                              key={`sell-${prod._id}-${prod.sellingPrice}`}
                              type="number"
                              min="1"
                              defaultValue={prod.sellingPrice}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              onBlur={(e) => {
                                const val = Number(e.target.value);
                                if (val > 0 && val !== prod.sellingPrice) {
                                  handleQuickPricing(
                                    prod,
                                    val,
                                    prod.originalPrice,
                                    Number(prod.originalPrice) > val
                                      ? prod.originalPriceVerified !== false
                                      : false
                                  );
                                }
                              }}
                              className="w-16 rounded border border-charcoal/15 px-1.5 py-0.5 text-xs font-semibold"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-charcoal/55">Cut ₹</span>
                            <input
                              key={`cut-${prod._id}-${prod.originalPrice || 'none'}`}
                              type="number"
                              min="0"
                              placeholder="-"
                              defaultValue={prod.originalPrice || ''}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              onBlur={(e) => {
                                const raw = e.target.value.trim();
                                const val = raw === '' ? null : Number(raw);
                                if (val !== (prod.originalPrice || null)) {
                                  handleQuickPricing(
                                    prod,
                                    prod.sellingPrice,
                                    val,
                                    Boolean(val && val > prod.sellingPrice)
                                  );
                                }
                              }}
                              className="w-16 rounded border border-charcoal/15 px-1.5 py-0.5 text-xs text-charcoal/70"
                            />
                            {Number(prod.originalPrice) > Number(prod.sellingPrice) && (
                              <label className="flex cursor-pointer items-center gap-1 text-[10px] font-semibold text-dusty-pink-dark">
                                <input
                                  type="checkbox"
                                  checked={prod.originalPriceVerified !== false && prod.discountPercent > 0}
                                  onChange={(e) =>
                                    handleQuickPricing(
                                      prod,
                                      prod.sellingPrice,
                                      prod.originalPrice,
                                      e.target.checked
                                    )
                                  }
                                  className="accent-sage-dark"
                                />
                                {prod.discountPercent > 0 ? `${prod.discountPercent}% OFF` : 'Show %'}
                              </label>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            defaultValue={prod.stock}
                            onBlur={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!Number.isNaN(val) && val !== prod.stock) {
                                handleQuickStock(prod, val);
                              }
                            }}
                            className="w-16 rounded-lg border border-charcoal/15 px-2 py-1 text-xs"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{prod.condition}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2.5 py-0.5 text-[11px] font-semibold ${
                            prod.isDraft
                              ? 'bg-beige text-charcoal'
                              : prod.isActive
                                ? 'bg-sage/15 text-sage-dark'
                                : 'bg-dusty-pink/20 text-dusty-pink-dark'
                          }`}
                        >
                          {prod.isDraft ? 'Draft' : prod.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/product/${prod.slug || prod._id}`}
                            target="_blank"
                            className="rounded-lg p-1.5 text-charcoal/60 hover:bg-beige"
                            title="View on Storefront"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/kriti/admin/products/${prod._id}/edit`}
                            className="rounded-lg p-1.5 text-sage-dark hover:bg-sage/15"
                            title="Edit Product"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(prod)}
                            className="rounded-lg p-1.5 text-charcoal/70 hover:bg-beige"
                            title={prod.isActive ? 'Deactivate' : 'Activate'}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="rounded-lg p-1.5 text-dusty-pink-dark hover:bg-dusty-pink/15"
                            title="Delete Product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-charcoal/10 px-4 py-3 text-xs">
            <span>
              Page {pagination.page} of {pagination.pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
