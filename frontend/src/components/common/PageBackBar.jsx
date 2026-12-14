import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PageBackBar({
  title,
  badge = null,
  right = null,
  fallbackTo = '/',
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  };

  return (
    <div className="mb-3 flex items-center justify-between gap-3 border-b border-charcoal/10 pb-2.5 sm:mb-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Go back"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-charcoal/15 bg-white text-charcoal transition hover:border-charcoal hover:bg-cream"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="truncate font-serif text-lg font-bold text-charcoal sm:text-xl">
            {title}
          </h1>
          {badge && <span className="shrink-0 text-xs text-charcoal/55">{badge}</span>}
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
