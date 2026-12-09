import { Disc3, Music2 } from 'lucide-react';
import { useState } from 'react';
import type { Track } from '../types/music';

interface CoverArtProps {
  gradient: [string, string];
  accent?: string;
  artworkUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isPlaying?: boolean;
  isLocal?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CoverArtProps['size']>, string> = {
  xs: 'w-10 h-10 rounded-md',
  sm: 'w-12 h-12 rounded-md',
  md: 'w-14 h-14 rounded-lg',
  lg: 'w-36 h-36 rounded-xl',
  xl: 'w-64 h-64 sm:w-72 sm:h-72 rounded-2xl',
};

export function CoverArt({
  gradient,
  accent = '#1DB954',
  artworkUrl,
  size = 'sm',
  isPlaying = false,
  isLocal = false,
  className = '',
}: CoverArtProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const iconSize = size === 'xl' ? 68 : size === 'lg' ? 40 : size === 'md' ? 22 : 18;
  const showImage = Boolean(artworkUrl) && !imgFailed;

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center shadow-lg select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${gradient[0]} 0%, ${gradient[1]} 100%)`,
      }}
    >
      {showImage ? (
        <img
          src={artworkUrl}
          alt=""
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <>
          <div
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 30% 25%, ${accent} 0%, transparent 58%)`,
            }}
          />
          {size === 'xl' || size === 'lg' ? (
            <div
              className={`rounded-full border border-white/15 flex items-center justify-center p-4 bg-black/15 backdrop-blur-[2px] ${
                isPlaying ? 'animate-[spin_14s_linear_infinite]' : ''
              }`}
            >
              {isLocal ? (
                <Music2 size={iconSize} className="text-white/90 drop-shadow" />
              ) : (
                <Disc3 size={iconSize} className="text-white/90 drop-shadow" />
              )}
            </div>
          ) : isLocal ? (
            <Music2 size={iconSize} className="text-white/90 relative z-10" />
          ) : (
            <Disc3 size={iconSize} className="text-white/90 relative z-10" />
          )}
        </>
      )}
    </div>
  );
}

export function EqualizerBars() {
  return (
    <span className="inline-flex items-end gap-[2px] h-3.5 w-3.5" aria-hidden="true">
      <span className="w-[3px] bg-[#1DB954] rounded-full animate-eq-1" />
      <span className="w-[3px] bg-[#1DB954] rounded-full animate-eq-2" />
      <span className="w-[3px] bg-[#1DB954] rounded-full animate-eq-3" />
    </span>
  );
}

export function getTrackSubtitle(track: Track): string {
  return `${track.artist} • ${track.album}`;
}
