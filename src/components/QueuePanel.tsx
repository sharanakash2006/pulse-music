import { ListMusic, Trash2, X } from 'lucide-react';
import { formatTime } from '../data/catalog';
import type { Track } from '../types/music';
import { CoverArt, EqualizerBars } from './CoverArt';

interface QueuePanelProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  userQueueTracks: Track[];
  upcomingContextTracks: Track[];
  onPlayTrack: (trackId: string) => void;
  onRemoveFromUserQueue: (index: number) => void;
  onClearUserQueue: () => void;
  onClose?: () => void;
}

export function QueuePanel({
  currentTrack,
  isPlaying,
  userQueueTracks,
  upcomingContextTracks,
  onPlayTrack,
  onRemoveFromUserQueue,
  onClearUserQueue,
  onClose,
}: QueuePanelProps) {
  return (
    <div className="flex flex-col h-full bg-[#121212] text-white">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
        <div className="flex items-center gap-2 font-bold text-base">
          <ListMusic size={18} className="text-[#1DB954]" />
          <span>Queue</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close queue"
            className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {currentTrack && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2.5">
              Now Playing
            </h3>
            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/10">
              <CoverArt
                gradient={currentTrack.coverGradient}
                accent={currentTrack.coverAccent}
                artworkUrl={currentTrack.artworkUrl}
                size="sm"
                isLocal={currentTrack.source === 'local'}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#1DB954] truncate">
                  {currentTrack.title}
                </div>
                <div className="text-xs text-neutral-300 truncate">{currentTrack.artist}</div>
              </div>
              {isPlaying && <EqualizerBars />}
            </div>
          </section>
        )}

        {userQueueTracks.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Next in Queue ({userQueueTracks.length})
              </h3>
              <button
                type="button"
                onClick={onClearUserQueue}
                className="text-xs font-semibold text-neutral-400 hover:text-white flex items-center gap-1"
              >
                <Trash2 size={12} />
                Clear
              </button>
            </div>
            <div className="space-y-1">
              {userQueueTracks.map((track, idx) => (
                <div
                  key={`${track.id}-uq-${idx}`}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer group"
                  onClick={() => {
                    onRemoveFromUserQueue(idx);
                    onPlayTrack(track.id);
                  }}
                >
                  <CoverArt
                    gradient={track.coverGradient}
                    accent={track.coverAccent}
                    artworkUrl={track.artworkUrl}
                    size="xs"
                    isLocal={track.source === 'local'}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{track.title}</div>
                    <div className="text-xs text-neutral-400 truncate">{track.artist}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFromUserQueue(idx);
                    }}
                    aria-label="Remove from queue"
                    className="p-1.5 rounded-full text-neutral-400 hover:text-white"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2.5">
            Next Up
          </h3>
          {upcomingContextTracks.length === 0 ? (
            <p className="text-sm text-neutral-500">
              End of current list. Enable Repeat All or pick another track.
            </p>
          ) : (
            <div className="space-y-1">
              {upcomingContextTracks.map((track, idx) => (
                <div
                  key={`${track.id}-ctx-${idx}`}
                  onClick={() => onPlayTrack(track.id)}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer"
                >
                  <CoverArt
                    gradient={track.coverGradient}
                    accent={track.coverAccent}
                    artworkUrl={track.artworkUrl}
                    size="xs"
                    isLocal={track.source === 'local'}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{track.title}</div>
                    <div className="text-xs text-neutral-400 truncate">{track.artist}</div>
                  </div>
                  <span className="text-xs text-neutral-500 tabular-nums">
                    {formatTime(track.duration)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
