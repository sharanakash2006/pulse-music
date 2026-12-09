import { Check, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { Playlist, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface AddToPlaylistModalProps {
  track: Track | null;
  playlists: Playlist[];
  onClose: () => void;
  onAddTrack: (playlistId: string, trackId: string) => void;
  onCreatePlaylist: (name: string) => Playlist | null;
}

export function AddToPlaylistModal({
  track,
  playlists,
  onClose,
  onAddTrack,
  onCreatePlaylist,
}: AddToPlaylistModalProps) {
  const [newName, setNewName] = useState('');

  if (!track) return null;

  const customPlaylists = playlists.filter((p) => p.isCustom);

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onCreatePlaylist(newName);
    if (created) {
      onAddTrack(created.id, track.id);
      setNewName('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#242424] rounded-t-2xl sm:rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h3 className="font-bold text-base">Add to Playlist</h3>
            <p className="text-xs text-neutral-400 truncate max-w-[240px]">
              {track.title} — {track.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateAndAdd} className="p-4 border-b border-white/10 flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="flex-1 bg-white/10 border border-white/10 rounded-full px-4 py-2 text-sm text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#1DB954]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="px-4 py-2 rounded-full bg-[#1DB954] text-black font-bold text-sm disabled:opacity-40 flex items-center gap-1"
          >
            <Plus size={16} />
            Create
          </button>
        </form>

        <div className="max-h-64 overflow-y-auto p-3 space-y-1">
          {customPlaylists.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-6">
              Create your first custom playlist above to save tracks.
            </p>
          ) : (
            customPlaylists.map((pl) => {
              const hasTrack = pl.trackIds.includes(track.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    onAddTrack(pl.id, track.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/10 text-left"
                >
                  <CoverArt gradient={pl.coverGradient} size="xs" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{pl.name}</div>
                    <div className="text-xs text-neutral-400">{pl.trackIds.length} songs</div>
                  </div>
                  {hasTrack && <Check size={18} className="text-[#1DB954]" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
