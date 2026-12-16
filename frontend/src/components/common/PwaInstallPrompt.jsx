import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

const DISMISS_KEY = 'tmf_pwa_prompt_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

const isStandaloneMode = () => {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
};

const isIosSafari = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppleTouch =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isAppleTouch && isSafari;
};

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      const ts = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return ts > 0 && Date.now() - ts < DISMISS_COOLDOWN_MS;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isStandaloneMode()) return undefined;

    if (isIosSafari()) {
      setShowIosTip(true);
    }

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setShowIosTip(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (dismissed || isStandaloneMode() || (!deferredPrompt && !showIosTip)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } catch {
      // Ignore prompt errors
    }
  };

  return (
    <div className="fixed bottom-4 left-3 right-3 z-40 mx-auto max-w-md rounded-xl border border-charcoal/15 bg-white/95 p-3 shadow-lg backdrop-blur-md md:left-4 md:right-auto">
      <div className="flex items-center justify-between gap-3">
        <img
          src="/icons/icon-192.png"
          alt="THE MEOW FASHION"
          className="h-10 w-10 shrink-0 rounded-lg border border-charcoal/10 object-contain bg-cream"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-xs font-bold text-charcoal">
            THE MEOW FASHION App
          </p>
          {deferredPrompt ? (
            <p className="text-[11px] text-charcoal/70">
              Install for faster browsing &amp; one-tap access.
            </p>
          ) : (
            <p className="flex flex-wrap items-center gap-1 text-[11px] text-charcoal/70">
              Tap <Share className="inline h-3 w-3 text-sage-dark" /> then{' '}
              <strong className="text-charcoal">Add to Home Screen</strong>.
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1 rounded-md bg-charcoal px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-sage-dark"
            >
              <Download className="h-3.5 w-3.5" /> Install
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="rounded-md p-1.5 text-charcoal/55 hover:bg-beige hover:text-charcoal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
