import React, { useState } from 'react';
import { Image as ImageIcon, PlaySquare, User } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackType?: 'image' | 'person' | 'video';
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackType = 'image',
  fallbackLabel,
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    const FallbackIcon =
      fallbackType === 'person' ? User : fallbackType === 'video' ? PlaySquare : ImageIcon;
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-surface-container via-surface-container-low to-primary-container/40 text-on-surface-variant p-3 text-center"
        role="img"
        aria-label={alt}
      >
        <FallbackIcon className="w-6 h-6 text-secondary/80" aria-hidden="true" />
        {(fallbackLabel || alt) && fallbackType !== 'person' && (
          <span className="text-[11px] font-medium text-on-surface-variant/90 line-clamp-2">
            {fallbackLabel || alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
