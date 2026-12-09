import { ArrowLeft, Pause, Play, Shuffle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatTime } from '../data/catalog';
import type { Track } from '../types/music';
import { CoverArt } from './CoverArt';
import { TrackRow } from './TrackRow';

interface PlaylistDetailViewProps {
  title: string;
  description: string;
  gradient: [string, string];
  artworkUrl?: string;
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: string[];
  canDeletePlaylist?: boolean;
  canRemoveTrack?: boolean;
  onBack: () => void;
  onPlayTrack: (trackId: string, contextIds: string[]) => void;
  onTogglePlay: () => void;
  onShufflePlay: (contextIds: string[]) => void;
  onToggleLike: (trackId: string) => void;
  onAddToQueue: (trackId: string) => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onRemoveTrack?: (trackId: string) => void;
  onDeletePlaylist?: () => void;
}

export function PlaylistDetailView({
  title,
  description,
  gradient,
  artworkUrl,
  tracks,
  currentTrackId,
  isPlaying,
  likedIds,
  canDeletePlaylist = false,
  canRemoveTrack = false,
  onBack,
  onPlayTrack,
  onTogglePlay,
  onShufflePlay,
  onToggleLike,
  onAddToQueue,
  onOpenAddToPlaylist,
  onRemoveTrack,
  onDeletePlaylist,
}: PlaylistDetailViewProps) {
  const [visibleCount, setVisibleCount] = useState(60);
  const trackIds = tracks.map((t) => t.id);
  const visibleTracks = tracks.slice(0, visibleCount);
  const totalSec = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const isPlayingFromThisList =
    isPlaying && currentTrackId !== null && trackIds.includes(currentTrackId);

  const handleMainPlay = () => {
    if (tracks.length === 0) return;
    if (currentTrackId && trackIds.includes(currentTrackId)) {
      onTogglePlay();
    } else {
      onPlayTrack(tracks[0].id, trackIds);
    }
  };

  return (
    <div className="min-h-full">
      {/* Hero Header */}
      <div
        className="px-4 sm:px-6 pt-4 pb-6"
        style={{
          background: `linear-gradient(180deg, ${gradient[1]}cc 0%, ${gradient[0]}88 55%, #121212 100%)`,
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={onBack}
            className="p-2 -ml-2 rounded-full bg-black/30 hover:bg-black/50 text-white"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>

          {canDeletePlaylist && onDeletePlaylist && (
            <button
              type="button"
              onClick={onDeletePlaylist}
              className="px-3 py-1.5 rounded-full bg-black/35 hover:bg-rose-600/80 text-xs font-semibold flex items-center gap-1.5 text-white transition-colors"
            >
              <Trash2 size={14} />
              Delete Playlist
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-5">
          <div className="mx-auto sm:mx-0">
            <CoverArt gradient={gradient} artworkUrl={artworkUrl} size="lg" />
          </div>
          <div className="space-y-1.5 text-center sm:text-left">
            <span className="text-[11px] font-bold uppercase tracking-widest text-white/80">
              Playlist
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
            <p className="text-sm text-neutral-300 max-w-xl">{description}</p>
            <p className="text-xs text-neutral-400 font-medium pt-1">
              {tracks.length} {tracks.length === 1 ? 'song' : 'songs'} • {formatTime(totalSec)}
            </p>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-6 py-3 flex items-center gap-4">
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={handleMainPlay}
          className="w-12 h-12 rounded-full bg-[#1DB954] text-black flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition disabled:opacity-40"
          aria-label={isPlayingFromThisList ? 'Pause playlist' : 'Play playlist'}
        >
          {isPlayingFromThisList ? (
            <Pause size={22} fill="currentColor" />
          ) : (
            <Play size={22} fill="currentColor" className="ml-0.5" />
          )}
        </button>

        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => onShufflePlay(trackIds)}
          className="px-4 py-2 rounded-full border border-white/20 hover:border-white text-sm font-semibold flex items-center gap-2 disabled:opacity-40"
        >
          <Shuffle size={16} />
          Shuffle
        </button>
      </div>

      {/* Track List */}
      <div className="px-2 sm:px-4 pb-8 space-y-1">
        {tracks.length === 0 ? (
          <div className="text-center py-12 text-neutral-400 text-sm">
            No tracks in this playlist yet. Use the &ldquo;...&rdquo; menu on any track to add it here.
          </div>
        ) : (
          <>
            {visibleTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                isActive={currentTrackId === track.id}
                isPlaying={isPlaying}
                isLiked={likedIds.includes(track.id)}
                onPlay={() => onPlayTrack(track.id, trackIds)}
                onTogglePlay={onTogglePlay}
                onToggleLike={() => onToggleLike(track.id)}
                onAddToQueue={() => onAddToQueue(track.id)}
                onOpenAddToPlaylist={() => onOpenAddToPlaylist(track)}
                onRemove={
                  canRemoveTrack && onRemoveTrack ? () => onRemoveTrack(track.id) : undefined
                }
                removeLabel={track.source === 'local' ? 'Delete local track' : 'Remove from playlist'}
              />
            ))}
            {visibleCount < tracks.length && (
              <div className="pt-4 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 60)}
                  className="px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold"
                >
                  Load More Songs ({visibleCount} / {tracks.length})
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
