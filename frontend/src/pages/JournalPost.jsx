import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { ListCardSkeleton } from '../components/common/SkeletonLoaders';
import PageBackBar from '../components/common/PageBackBar';

export default function JournalPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/blog/${slug}`)
      .then(({ data }) => setPost(data.post))
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <ListCardSkeleton count={2} />;
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold">Article Not Found</h1>
        <Link to="/journal" className="btn-primary mt-6">
          Back to Fashion Journal
        </Link>
      </div>
    );
  }

  return (
    <article className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title={post.title} badge={post.category || null} fallbackTo="/journal" />

      <div className="card-boutique overflow-hidden">
        {post.coverImage?.url && (
          <div className="aspect-[16/9] w-full overflow-hidden bg-beige">
            <img
              src={resolveImageUrl(post.coverImage.url)}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="space-y-4 p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-charcoal/60">
            <span className="rounded bg-sage/15 px-2.5 py-0.5 font-semibold text-sage-dark">
              {post.category}
            </span>
            <span>By {post.author}</span>
            <span>{new Date(post.createdAt).toLocaleDateString('en-IN')}</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {post.title}
          </h1>
          <div className="whitespace-pre-line pt-2 text-sm leading-relaxed text-charcoal/85 sm:text-base">
            {post.content}
          </div>
        </div>
      </div>
    </article>
  );
}
