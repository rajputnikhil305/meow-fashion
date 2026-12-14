import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { JournalGridSkeleton } from '../components/common/SkeletonLoaders';
import PageBackBar from '../components/common/PageBackBar';

export default function Journal() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/blog?limit=24')
      .then(({ data }) => setPosts(data.posts || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title="Fashion Journal" />

      {loading ? (
        <JournalGridSkeleton count={6} />
      ) : posts.length === 0 ? (
        <div className="card-boutique p-10 text-center text-sm text-charcoal/70">
          No journal articles published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post._id}
              to={`/journal/${post.slug}`}
              className="card-boutique flex flex-col overflow-hidden transition-colors hover:border-charcoal/25"
            >
              {post.coverImage?.url ? (
                <div className="aspect-[16/10] w-full overflow-hidden bg-beige/40">
                  <img
                    src={resolveImageUrl(post.coverImage.url)}
                    alt={post.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/10] items-center justify-center bg-beige/50 text-sage-dark">
                  <BookOpen className="h-8 w-8" />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-dark">
                    {post.category}
                  </span>
                  <h2 className="mt-1 font-serif text-xl font-bold text-charcoal">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal/75">
                    {post.excerpt}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-charcoal">
                  Read Full Guide <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
