import { useEffect, useState } from 'react';
import { Check, X, Trash2, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ReviewsAdmin() {
  const [reviews, setReviews] = useState([]);

  const load = () => {
    api.get('/admin/reviews').then(({ data }) => setReviews(data.reviews || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id, status) => {
    try {
      const { data } = await api.patch(`/admin/reviews/${id}`, { status });
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await api.delete(`/admin/reviews/${id}`);
      toast.success('Review deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-charcoal">
          Customer Review Moderation
        </h1>
        <p className="text-xs text-charcoal/65">
          Only Approved reviews appear on the customer website
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="card-boutique p-8 text-center text-xs text-charcoal/60">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev._id} className="card-boutique flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="flex text-sage-dark">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      rev.status === 'Approved'
                        ? 'bg-sage/15 text-sage-dark'
                        : rev.status === 'Rejected'
                          ? 'bg-dusty-pink/20 text-dusty-pink-dark'
                          : 'bg-beige text-charcoal'
                    }`}
                  >
                    {rev.status}
                  </span>
                </div>
                {rev.title && <p className="font-serif text-base font-bold">{rev.title}</p>}
                <p className="text-sm text-charcoal/85">{rev.comment}</p>
                <p className="text-xs text-charcoal/60">
                  By {rev.customerName} | {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moderate(rev._id, 'Approved')}
                  className="inline-flex items-center gap-1 rounded-md bg-sage-dark px-3 py-1.5 text-xs font-medium text-white hover:bg-sage"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => moderate(rev._id, 'Rejected')}
                  className="inline-flex items-center gap-1 rounded-md border border-dusty-pink px-3 py-1.5 text-xs font-medium text-dusty-pink-dark"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(rev._id)}
                  className="rounded-md p-1.5 text-charcoal/60 hover:bg-beige"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
