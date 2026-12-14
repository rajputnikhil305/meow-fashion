import { useState } from 'react';
import { useStoreSettings } from '../../context/StoreSettingsContext';

export default function BrandLogo({ className = 'h-12 w-auto', showTextFallback = true }) {
  const { settings } = useStoreSettings();
  const [imgError, setImgError] = useState(false);

  const rawLogo = settings?.storeLogo;
  const logoSrc =
    !rawLogo || rawLogo === '/assets/meow-fashion-logo.jpeg'
      ? '/assets/meow-fashion-logo.png'
      : rawLogo;

  if (imgError && showTextFallback) {
    return (
      <div className="inline-flex flex-col leading-none">
        <span className="font-serif text-lg font-semibold tracking-wider text-charcoal">
          {settings?.storeName || 'THE MEOW FASHION'}
        </span>
        <span className="text-[10px] tracking-[0.25em] text-sage-dark">
          {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}
        </span>
      </div>
    );
  }

  return (
    <img
      src={logoSrc}
      alt={`${settings?.storeName || 'THE MEOW FASHION'} logo`}
      onError={() => setImgError(true)}
      className={`object-contain select-none ${
        logoSrc.toLowerCase().endsWith('.png') ? '' : 'mix-blend-multiply'
      } ${className}`}
      style={{ objectFit: 'contain' }}
    />
  );
}
