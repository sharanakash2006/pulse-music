import {
  Heart,
  Home,
  Library,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../data/catalog';
import type { NavTab, RepeatMode, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface PlayerChromeProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  isLoadingTrack: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isLiked: boolean;
  queueOpen: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: () => void;
  onOpenNowPlaying: () => void;
  onToggleQueue: () => void;
}

export function PlayerChrome({
  activeTab,
  onSelectTab,
  currentTrack,
  isPlaying,
  isLoadingTrack,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  isLiked,
  queueOpen,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onOpenNowPlaying,
  onToggleQueue,
}: PlayerChromeProps) {
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <>
      {/* Mobile Mini-Player (above mobile bottom nav) */}
      {currentTrack && (
        <div className="md:hidden fixed bottom-[64px] left-2 right-2 z-30">
          <div
            onClick={onOpenNowPlaying}
            className="relative rounded-xl overflow-hidden shadow-2xl border border-white/10 cursor-pointer backdrop-blur-md"
            style={{
              background: `linear-gradient(90deg, ${currentTrack.coverGradient[0]}ee 0%, #1f1f1fee 100%)`,
            }}
          >
            <div className="flex items-center gap-3 px-2.5 py-2">
              <CoverArt
                gradient={currentTrack.coverGradient}
                accent={currentTrack.coverAccent}
                artworkUrl={currentTrack.artworkUrl}
                size="xs"
                isLocal={currentTrack.source === 'local'}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white truncate">
                  {currentTrack.title}
                </div>
                <div className="text-xs text-neutral-300 truncate">{currentTrack.artist}</div>
              </div>

              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={onToggleLike}
                  aria-label="Like track"
                  className={`p-2 rounded-full ${isLiked ? 'text-[#1DB954]' : 'text-neutral-200'}`}
                >
                  <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="p-2 rounded-full text-white"
                >
                  {isLoadingTrack ? (
                    <span className="w-5 h-5 block rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : isPlaying ? (
                    <Pause size={22} fill="currentColor" />
                  ) : (
                    <Play size={22} fill="currentColor" />
                  )}
                </button>
              </div>
            </div>

            {/* Thin progress bar at bottom edge */}
            <div className="h-[2.5px] w-full bg-white/15">
              <div
                className="h-full bg-white transition-[width] duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[64px] bg-gradient-to-t from-black via-black/95 to-black/85 backdrop-blur-lg border-t border-white/10 flex items-center justify-around px-2"
        aria-label="Mobile navigation"
      >
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'search', label: 'Search', Icon: Search },
            { id: 'library', label: 'Your Library', Icon: Library },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-4 transition-colors ${
                active ? 'text-white' : 'text-neutral-400'
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
              <span className="text-[11px] font-medium">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Desktop Bottom Player Bar */}
      <footer className="hidden md:flex fixed bottom-0 left-0 right-0 z-30 h-[88px] bg-[#090c12]/90 backdrop-blur-2xl border-t border-white/10 px-4 items-center justify-between gap-4">
        {/* Left: Track Info */}
        <div className="flex items-center gap-3.5 min-w-0 w-[30%]">
          {currentTrack ? (
            <>
              <button
                type="button"
                onClick={onOpenNowPlaying}
                className="group relative shrink-0"
                title="Expand Now Playing"
              >
                <CoverArt
                  gradient={currentTrack.coverGradient}
                  accent={currentTrack.coverAccent}
                  artworkUrl={currentTrack.artworkUrl}
                  size="md"
                  isLocal={currentTrack.source === 'local'}
                />
                <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-lg flex items-center justify-center transition-opacity">
                  <Maximize2 size={16} />
                </span>
              </button>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={onOpenNowPlaying}
                  className="text-sm font-semibold text-white hover:underline truncate block max-w-full text-left"
                >
                  {currentTrack.title}
                </button>
                <div className="text-xs text-neutral-400 truncate">{currentTrack.artist}</div>
              </div>
              <button
                type="button"
                onClick={onToggleLike}
                aria-label="Like track"
                className={`p-1.5 rounded-full shrink-0 transition-colors ${
                  isLiked ? 'text-[#1DB954]' : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Heart size={17} fill={isLiked ? 'currentColor' : 'none'} />
              </button>
            </>
          ) : (
            <div className="text-xs text-neutral-500">Select a track to play</div>
          )}
        </div>

        {/* Center: Controls + Seek Bar */}
        <div className="flex flex-col items-center gap-1.5 w-[40%] max-w-[600px]">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Toggle shuffle"
              className={`relative p-1.5 transition-colors ${
                shuffle ? 'text-[#1DB954]' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Shuffle size={17} />
              {shuffle && (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1DB954]" />
              )}
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="p-1.5 text-neutral-300 hover:text-white transition-colors"
            >
              <SkipBack size={20} fill="currentColor" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1DB954] via-emerald-300 to-amber-300 text-black flex items-center justify-center shadow-[0_0_20px_rgba(29,185,84,0.45)] hover:scale-105 active:scale-95 transition-transform"
            >
              {isLoadingTrack ? (
                <span className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin" />
              ) : isPlaying ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="p-1.5 text-neutral-300 hover:text-white transition-colors"
            >
              <SkipForward size={20} fill="currentColor" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label="Cycle repeat mode"
              className={`relative p-1.5 transition-colors ${
                repeatMode !== 'off' ? 'text-[#1DB954]' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={17} />}
              {repeatMode !== 'off' && (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1DB954]" />
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-2.5">
            <span className="text-[11px] text-neutral-400 tabular-nums w-9 text-right">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek progress"
              className="spotify-range flex-1 h-3"
              style={{
                background: `linear-gradient(to right, #1DB954 0%, #fbbf24 ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
                backgroundSize: '100% 4px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }}
            />
            <span className="text-[11px] text-neutral-400 tabular-nums w-9">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Queue + Volume */}
        <div className="flex items-center justify-end gap-3 w-[30%]">
          <button
            type="button"
            onClick={onToggleQueue}
            aria-label="Toggle queue"
            className={`p-2 rounded-full transition-colors ${
              queueOpen ? 'text-[#1DB954] bg-white/10' : 'text-neutral-400 hover:text-white'
            }`}
            title="Queue"
          >
            <ListMusic size={18} />
          </button>

          <div className="flex items-center gap-2 w-32">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="text-neutral-300 hover:text-white"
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
              className="spotify-range flex-1 h-3"
              style={{
                background: `linear-gradient(to right, #ffffff ${volPct}%, rgba(255,255,255,0.22) ${volPct}%)`,
                backgroundSize: '100% 4px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }}
            />
          </div>

          <button
            type="button"
            onClick={onOpenNowPlaying}
            aria-label="Open full-screen player"
            className="p-2 rounded-full text-neutral-400 hover:text-white"
            title="Full screen player"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </footer>
    </>
  );
}
