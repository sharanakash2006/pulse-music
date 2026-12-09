import { Download, Heart, ListPlus, MoreHorizontal, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatTime } from '../data/catalog';
import type { Track } from '../types/music';
import { CoverArt, EqualizerBars, getTrackSubtitle } from './CoverArt';

interface TrackRowProps {
  track: Track;
  index?: number;
  isActive: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  onPlay: () => void;
  onTogglePlay: () => void;
  onToggleLike: () => void;
  onAddToQueue: () => void;
  onOpenAddToPlaylist: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}

export function TrackRow({
  track,
  index,
  isActive,
  isPlaying,
  isLiked,
  onPlay,
  onTogglePlay,
  onToggleLike,
  onAddToQueue,
  onOpenAddToPlaylist,
  onRemove,
  removeLabel = 'Remove',
}: TrackRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleRowClick = () => {
    if (isActive) {
      onTogglePlay();
    } else {
      onPlay();
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
        isActive ? 'bg-white/10' : 'hover:bg-white/[0.06] active:bg-white/10'
      }`}
      onClick={handleRowClick}
    >
      {index !== undefined && (
        <div className="w-6 text-center text-sm tabular-nums text-neutral-400 shrink-0 hidden sm:flex items-center justify-center">
          {isActive && isPlaying ? (
            <EqualizerBars />
          ) : (
            <>
              <span className="group-hover:hidden">{index + 1}</span>
              <span className="hidden group-hover:inline text-white">
                {isActive && isPlaying ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
              </span>
            </>
          )}
        </div>
      )}

      <div className="relative">
        <CoverArt
          gradient={track.coverGradient}
          accent={track.coverAccent}
          artworkUrl={track.artworkUrl}
          size="sm"
          isLocal={track.source === 'local'}
        />
        {isActive && isPlaying && (
          <div className="sm:hidden absolute inset-0 bg-black/50 rounded-md flex items-center justify-center">
            <EqualizerBars />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className={`text-[15px] font-medium truncate ${isActive ? 'text-[#1DB954]' : 'text-white'}`}>
          {track.title}
        </div>
        <div className="text-xs text-neutral-400 truncate flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-[1px] rounded bg-[#1DB954]/15 text-[10px] font-semibold text-[#1DB954] uppercase tracking-wide shrink-0">
            {track.source === 'local' ? 'Device' : 'Tamil'}
          </span>
          <span className="truncate">{getTrackSubtitle(track)}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onToggleLike}
          aria-label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
          className={`p-2 rounded-full transition-colors ${
            isLiked ? 'text-[#1DB954]' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Heart size={17} fill={isLiked ? 'currentColor' : 'none'} />
        </button>

        <span className="text-xs text-neutral-400 tabular-nums w-9 text-right hidden sm:inline-block">
          {track.duration > 0 ? formatTime(track.duration) : 'Full'}
        </span>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Track options"
          className="p-2 rounded-full text-neutral-400 hover:text-white transition-colors"
        >
          <MoreHorizontal size={18} />
        </button>
      </div>

      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
            }}
          />
          <div
            className="absolute right-3 top-12 z-40 w-48 rounded-xl bg-[#282828] border border-white/10 shadow-2xl py-1.5 text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                onAddToQueue();
                setMenuOpen(false);
              }}
              className="w-full px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-white/10 text-left text-neutral-100"
            >
              <ListPlus size={16} className="text-neutral-400" />
              Add to queue
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenAddToPlaylist();
                setMenuOpen(false);
              }}
              className="w-full px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-white/10 text-left text-neutral-100"
            >
              <Plus size={16} className="text-neutral-400" />
              Add to playlist
            </button>
            {track.audioUrl && (
              <a
                href={track.audioUrl}
                download={`${track.title.replace(/[<>:"/\\|?*]+/g, '_')}.mp3`}
                onClick={() => setMenuOpen(false)}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-white/10 text-left text-amber-300 font-medium"
              >
                <Download size={16} />
                Download MP3
              </a>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-white/10 text-left text-rose-400"
              >
                <Trash2 size={16} />
                {removeLabel}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
