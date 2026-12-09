import {
  ChevronDown,
  Download,
  Gauge,
  Heart,
  ListMusic,
  ListPlus,
  Moon,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { formatTime } from '../data/catalog';
import type { RepeatMode, Track } from '../types/music';
import { CoverArt } from './CoverArt';
import { QueuePanel } from './QueuePanel';

interface NowPlayingModalProps {
  isOpen: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  isLoadingTrack: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playbackRate: number;
  sleepMinutesLeft: number | null;
  isLiked: boolean;
  userQueueTracks: Track[];
  upcomingContextTracks: Track[];
  onClose: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onCycleSleepTimer: () => void;
  onCyclePlaybackRate: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: () => void;
  onAddToQueue: (trackId: string) => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onPlayTrack: (trackId: string) => void;
  onRemoveFromUserQueue: (index: number) => void;
  onClearUserQueue: () => void;
}

export function NowPlayingModal({
  isOpen,
  currentTrack,
  isPlaying,
  isLoadingTrack,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  playbackRate,
  sleepMinutesLeft,
  isLiked,
  userQueueTracks,
  upcomingContextTracks,
  onClose,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onCycleSleepTimer,
  onCyclePlaybackRate,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onAddToQueue,
  onOpenAddToPlaylist,
  onPlayTrack,
  onRemoveFromUserQueue,
  onClearUserQueue,
}: NowPlayingModalProps) {
  const [showQueue, setShowQueue] = useState(false);

  if (!isOpen || !currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col text-white overflow-hidden"
      style={{
        background: `linear-gradient(180deg, ${currentTrack.coverGradient[1]} 0%, ${currentTrack.coverGradient[0]} 45%, #0c0c0c 100%)`,
      }}
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 sm:px-8 pt-4 pb-2 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Collapse player"
          className="p-2 rounded-full hover:bg-white/10 active:scale-95 transition"
        >
          <ChevronDown size={26} />
        </button>

        <div className="text-center min-w-0 px-2">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/70 font-semibold">
            Playing From{' '}
            {currentTrack.source === 'local' ? 'My Device Files' : 'pulsemusic.com Tamil'}
          </div>
          <div className="text-xs font-bold truncate max-w-[200px] sm:max-w-xs">
            {currentTrack.album}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowQueue((s) => !s)}
          aria-label="Toggle queue"
          className={`p-2 rounded-full transition ${
            showQueue ? 'bg-white/20 text-[#1DB954]' : 'hover:bg-white/10 text-white'
          }`}
        >
          <ListMusic size={22} />
        </button>
      </header>

      {showQueue ? (
        <div className="flex-1 overflow-hidden rounded-t-2xl mt-2 border-t border-white/10">
          <QueuePanel
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            userQueueTracks={userQueueTracks}
            upcomingContextTracks={upcomingContextTracks}
            onPlayTrack={onPlayTrack}
            onRemoveFromUserQueue={onRemoveFromUserQueue}
            onClearUserQueue={onClearUserQueue}
            onClose={() => setShowQueue(false)}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between px-6 sm:px-10 pb-8 pt-3 max-w-lg w-full mx-auto overflow-y-auto">
          {/* Artwork + Live Equalizer Aura */}
          <div className="flex-1 flex flex-col items-center justify-center py-4 gap-5">
            <div
              className={`relative p-1.5 rounded-3xl transition-all duration-500 ${
                isPlaying
                  ? 'bg-gradient-to-tr from-[#1DB954]/60 via-amber-400/50 to-rose-500/40 shadow-[0_0_60px_rgba(29,185,84,0.35)]'
                  : 'bg-white/10'
              }`}
            >
              <CoverArt
                gradient={currentTrack.coverGradient}
                accent={currentTrack.coverAccent}
                artworkUrl={currentTrack.artworkUrl}
                size="xl"
                isPlaying={isPlaying}
                isLocal={currentTrack.source === 'local' || currentTrack.source === 'server'}
                className="shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-transform duration-300"
              />
            </div>

            {isPlaying && (
              <div className="flex items-end justify-center gap-1.5 h-6">
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-1" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-2" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-3" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-4" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-2" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-1" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-3" />
                <span className="w-1 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-4" />
              </div>
            )}
          </div>

          <div className="space-y-5">
            {/* Track Meta & Like */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl font-bold tracking-tight truncate">{currentTrack.title}</h2>
                <p className="text-sm text-white/75 truncate mt-0.5">{currentTrack.artist}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAddToPlaylist(currentTrack)}
                  aria-label="Add to playlist"
                  className="p-2.5 rounded-full text-white/80 hover:text-white hover:bg-white/10"
                >
                  <Plus size={22} />
                </button>
                <button
                  type="button"
                  onClick={onToggleLike}
                  aria-label={isLiked ? 'Unlike' : 'Like'}
                  className={`p-2.5 rounded-full transition-transform active:scale-90 ${
                    isLiked ? 'text-[#1DB954]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  <Heart size={24} fill={isLiked ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            {/* Seek Bar */}
            <div>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(currentTime, duration || 1)}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek track"
                className="spotify-range w-full h-4"
                style={{
                  background: `linear-gradient(to right, #1DB954 0%, #fbbf24 ${progressPct}%, rgba(255,255,255,0.28) ${progressPct}%)`,
                  backgroundSize: '100% 4px',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                }}
              />
              <div className="flex justify-between text-xs text-white/70 tabular-nums mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Primary Playback Controls */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Shuffle"
                className={`p-2 transition-colors ${
                  shuffle ? 'text-[#1DB954]' : 'text-white/75 hover:text-white'
                }`}
              >
                <Shuffle size={22} />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous"
                className="p-2 text-white hover:scale-105 active:scale-95 transition"
              >
                <SkipBack size={32} fill="currentColor" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-16 h-16 rounded-full bg-gradient-to-br from-[#1DB954] via-emerald-300 to-amber-300 text-black flex items-center justify-center shadow-[0_0_32px_rgba(29,185,84,0.45)] hover:scale-105 active:scale-95 transition"
              >
                {isLoadingTrack ? (
                  <span className="w-6 h-6 rounded-full border-2 border-black border-t-transparent animate-spin" />
                ) : isPlaying ? (
                  <Pause size={28} fill="currentColor" />
                ) : (
                  <Play size={28} fill="currentColor" className="ml-1" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next"
                className="p-2 text-white hover:scale-105 active:scale-95 transition"
              >
                <SkipForward size={32} fill="currentColor" />
              </button>

              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label="Repeat mode"
                className={`p-2 transition-colors ${
                  repeatMode !== 'off' ? 'text-[#1DB954]' : 'text-white/75 hover:text-white'
                }`}
              >
                {repeatMode === 'one' ? <Repeat1 size={23} /> : <Repeat size={22} />}
              </button>
            </div>

            {/* Volume + Quick Queue Row */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="text-white/75 hover:text-white p-1"
              >
                {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="spotify-range flex-1 h-4"
                style={{
                  background: `linear-gradient(to right, #1DB954 ${volPct}%, rgba(255,255,255,0.22) ${volPct}%)`,
                  backgroundSize: '100% 4px',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                }}
              />
              <button
                type="button"
                onClick={() => onAddToQueue(currentTrack.id)}
                className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10"
              >
                <ListPlus size={14} />
                Queue
              </button>
            </div>

            {/* Pulse Premium Quick Perks Row */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {currentTrack.audioUrl && (
                <a
                  href={currentTrack.audioUrl}
                  download={`${currentTrack.title.replace(/[<>:"/\\|?*]+/g, '_')}.mp3`}
                  className="px-3 py-1.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Download size={13} />
                  <span>Save MP3</span>
                </a>
              )}
              <button
                type="button"
                onClick={onCycleSleepTimer}
                className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition ${
                  sleepMinutesLeft
                    ? 'bg-[#1DB954]/20 border-[#1DB954]/50 text-[#1DB954]'
                    : 'bg-white/10 hover:bg-white/15 border-white/10 text-white/85'
                }`}
              >
                <Moon size={13} />
                <span>{sleepMinutesLeft ? `Sleep: ${sleepMinutesLeft}m` : 'Sleep Timer'}</span>
              </button>
              <button
                type="button"
                onClick={onCyclePlaybackRate}
                className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition ${
                  playbackRate !== 1
                    ? 'bg-[#1DB954]/20 border-[#1DB954]/50 text-[#1DB954]'
                    : 'bg-white/10 hover:bg-white/15 border-white/10 text-white/85'
                }`}
              >
                <Gauge size={13} />
                <span>{playbackRate}x Speed</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
