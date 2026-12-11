import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { sanitizeSafeUrl } from '../../utils/formatters';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  eager?: boolean;
}

export function SafeImage({ src, alt, className = '', fallbackTitle, eager = false }: SafeImageProps) {
  const safeSrc = sanitizeSafeUrl(src, { allowRelativeAsset: true });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#081C15] via-[#0D2B22] to-[#164234] text-[#F8F5EE] p-6 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 text-[#C89D46] mb-2 opacity-85" strokeWidth={1.5} />
        <span className="font-display text-lg tracking-wide text-center text-[#F8F5EE]/90">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

