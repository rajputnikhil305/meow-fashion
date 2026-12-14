import { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { useStoreSettings } from '../../context/StoreSettingsContext';

export default function FloatingUtilities() {
  const { settings } = useStoreSettings();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const waDigits = String(settings?.whatsappNumber || '').replace(/\D/g, '');
  const normalizedWa =
    waDigits.length === 10
      ? `91${waDigits}`
      : waDigits.length === 11 && waDigits.startsWith('0')
        ? `91${waDigits.slice(1)}`
        : waDigits;

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0 })}
          aria-label="Back to top"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-charcoal/20 bg-white text-charcoal shadow-md transition-colors hover:bg-charcoal hover:text-white"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {normalizedWa && (
        <a
          href={`https://wa.me/${normalizedWa}?text=${encodeURIComponent(
            `Hello ${settings?.storeName || 'THE MEOW FASHION'}, I have a question about a clothing item.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Customer Support"
          className="inline-flex items-center gap-2 rounded-md bg-[#25D366] px-3.5 py-2.5 text-xs font-semibold text-white shadow-md transition-colors hover:bg-[#1EB954]"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp Support</span>
        </a>
      )}
    </div>
  );
}
