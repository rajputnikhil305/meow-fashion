import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';

const CATEGORIES = [
  'Fashion Tips',
  'Boutique Styling',
  'Capsule Wardrobe',
  'Sustainable Fashion',
  'Garment Care',
];

const EMPTY_FORM = {
  title: '',
  category: 'Boutique Styling',
  excerpt: '',
  content: '',
  coverImageUrl: '',
  isPublished: true,
};

export default function JournalAdmin() {
  const [posts, setPosts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get('/admin/blog').then(({ data }) => setPosts(data.posts || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleUploadCover = async (file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('images', file);
    try {
      const { data } = await api.post('/admin/products/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.images?.[0]?.url) {
        setForm((prev) => ({ ...prev, coverImageUrl: data.images[0].url }));
        toast.success('Cover image uploaded.');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/admin/blog/${editingId}`, form);
        toast.success('Article updated.');
      } else {
        await api.post('/admin/blog', form);
        toast.success('Article published.');
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (post) => {
    setEditingId(post._id);
    setForm({
      title: post.title,
      category: post.category,
      excerpt: post.excerpt,
      content: post.content,
      coverImageUrl: post.coverImage?.url || '',
      isPublished: Boolean(post.isPublished),
    });
  };

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    try {
      await api.delete(`/admin/blog/${post._id}`);
      toast.success('Article deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="card-boutique p-6">
          <h2 className="mb-4 font-serif text-xl font-bold">
            {editingId ? 'Edit Journal Article' : 'Write Journal Article'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Article Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-boutique"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-boutique"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <textarea
              rows={2}
              required
              placeholder="Short Excerpt *"
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="input-boutique"
            />
            <textarea
              rows={6}
              required
              placeholder="Full Article Content *"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="input-boutique"
            />
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Cover Image URL"
                value={form.coverImageUrl}
                onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                className="input-boutique"
              />
              <label className="btn-secondary w-full cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" /> Upload Cover Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleUploadCover(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="accent-sage-dark"
              />
              Published on Storefront
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                <Plus className="h-4 w-4" />
                {saving ? 'Saving...' : editingId ? 'Update Article' : 'Publish Article'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="card-boutique divide-y divide-charcoal/10 overflow-hidden">
          <div className="px-6 py-4">
            <h2 className="font-serif text-xl font-bold">
              Fashion Journal Articles ({posts.length})
            </h2>
          </div>
          {posts.map((post) => (
            <div key={post._id} className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-3">
                {post.coverImage?.url && (
                  <img
                    src={resolveImageUrl(post.coverImage.url)}
                    alt={post.title}
                    className="h-12 w-16 rounded object-cover"
                  />
                )}
                <div>
                  <p className="font-medium text-charcoal">{post.title}</p>
                  <p className="text-xs text-charcoal/60">
                    {post.category} | {post.isPublished ? 'Published' : 'Draft'}
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => startEdit(post)}
                  className="rounded-md p-2 text-sage-dark hover:bg-sage/15"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(post)}
                  className="rounded-md p-2 text-dusty-pink-dark hover:bg-dusty-pink/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
