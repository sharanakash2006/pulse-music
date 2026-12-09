import {
  Crown,
  Disc3,
  Download,
  Flame,
  Heart,
  Home,
  Library,
  LogOut,
  Music2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { AdminUploadModal } from './components/AdminUploadModal';
import { CoverArt } from './components/CoverArt';
import { InstallAppModal } from './components/InstallAppModal';
import { LoginPage } from './components/LoginPage';
import { NowPlayingModal } from './components/NowPlayingModal';
import { PlayerChrome } from './components/PlayerChrome';
import { PlaylistDetailView } from './components/PlaylistDetailView';
import { QueuePanel } from './components/QueuePanel';
import { TrackRow } from './components/TrackRow';
import { GENRE_CARDS } from './data/catalog';
import { useAuth } from './hooks/useAuth';
import { useMusicPlayer } from './hooks/useMusicPlayer';
import { usePwaInstall } from './hooks/usePwaInstall';
import type { NavTab, Track } from './types/music';

type CollectionView =
  | { type: 'liked' }
  | { type: 'playlist'; playlistId: string }
  | null;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function App() {
  const auth = useAuth();
  const currentUser = auth.currentUser;
  const player = useMusicPlayer(currentUser?.id ?? null, auth.token);
  const pwa = usePwaInstall();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [collectionView, setCollectionView] = useState<CollectionView>(null);
  const [homeFolderFilter, setHomeFolderFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [adminUploadOpen, setAdminUploadOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [homeVisibleCount, setHomeVisibleCount] = useState(60);
  const [searchVisibleCount, setSearchVisibleCount] = useState(60);

  useEffect(() => {
    setCollectionView(null);
    setAccountMenuOpen(false);
    setNowPlayingOpen(false);
    setActiveTab('home');
  }, [currentUser?.id]);

  // Dynamic Tamil folders/eras created by Owner uploads
  const folderCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of player.allTracks) {
      counts.set(t.genre, (counts.get(t.genre) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [player.allTracks]);

  const filteredHomeTracks = useMemo(() => {
    if (homeFolderFilter === 'all') return player.allTracks;
    return player.allTracks.filter((t) => t.genre === homeFolderFilter);
  }, [player.allTracks, homeFolderFilter]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return player.allTracks;
    return player.allTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q),
    );
  }, [player.allTracks, searchQuery]);

  const likedTracks = useMemo(
    () =>
      player.likedIds
        .map((id) => player.trackMap.get(id))
        .filter((t): t is Track => Boolean(t)),
    [player.likedIds, player.trackMap],
  );

  if (auth.isCheckingAuth) {
    return (
      <div className="h-screen w-full bg-[#121212] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#1DB954] border-t-transparent animate-spin" />
          <span className="text-xs text-neutral-400">Loading pulsemusic.com...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLogin={auth.login} onRegister={auth.register} />;
  }

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setCollectionView(null);
  };

  const handleShufflePlay = (ids: string[]) => {
    if (ids.length === 0) return;
    const randomId = ids[Math.floor(Math.random() * ids.length)];
    if (!player.shuffle) player.toggleShuffle();
    player.playTrack(randomId, ids);
  };

  const handleCreatePlaylistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pl = player.createPlaylist(newPlaylistName);
    if (pl) {
      setNewPlaylistName('');
      setCreatePlaylistOpen(false);
      setCollectionView({ type: 'playlist', playlistId: pl.id });
    }
  };

  const renderCollectionDetail = () => {
    if (!collectionView) return null;

    if (collectionView.type === 'liked') {
      return (
        <PlaylistDetailView
          title="Liked Songs"
          description={`${currentUser.name}'s favorite Tamil songs saved in one place.`}
          gradient={['#4f46e5', '#7e22ce']}
          tracks={likedTracks}
          currentTrackId={player.currentTrackId}
          isPlaying={player.isPlaying}
          likedIds={player.likedIds}
          onBack={() => setCollectionView(null)}
          onPlayTrack={player.playTrack}
          onTogglePlay={player.togglePlay}
          onShufflePlay={handleShufflePlay}
          onToggleLike={(id) => player.toggleLike(id)}
          onAddToQueue={(id) => player.addToQueue(id)}
          onOpenAddToPlaylist={setPlaylistModalTrack}
        />
      );
    }

    const pl = player.playlists.find((p) => p.id === collectionView.playlistId);
    if (!pl) return null;
    const plTracks = pl.trackIds
      .map((id) => player.trackMap.get(id))
      .filter((t): t is Track => Boolean(t));

    return (
      <PlaylistDetailView
        title={pl.name}
        description={pl.description}
        gradient={pl.coverGradient}
        artworkUrl={pl.artworkUrl}
        tracks={plTracks}
        currentTrackId={player.currentTrackId}
        isPlaying={player.isPlaying}
        likedIds={player.likedIds}
        canDeletePlaylist={Boolean(pl.isCustom)}
        canRemoveTrack={Boolean(pl.isCustom) || auth.isOwner}
        onBack={() => setCollectionView(null)}
        onPlayTrack={player.playTrack}
        onTogglePlay={player.togglePlay}
        onShufflePlay={handleShufflePlay}
        onToggleLike={(id) => player.toggleLike(id)}
        onAddToQueue={(id) => player.addToQueue(id)}
        onOpenAddToPlaylist={setPlaylistModalTrack}
        onRemoveTrack={(trackId) => {
          if (pl.isCustom) {
            player.removeTrackFromPlaylist(pl.id, trackId);
          } else if (auth.isOwner) {
            void player.deleteServerTrack(trackId);
          }
        }}
        onDeletePlaylist={() => {
          player.deletePlaylist(pl.id);
          setCollectionView(null);
        }}
      />
    );
  };

  const renderUserMenuButton = () => (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAccountMenuOpen((o) => !o)}
        className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-gradient-to-r from-[#1DB954]/20 via-[#0d1118]/90 to-amber-400/20 hover:brightness-110 border border-amber-400/35 transition-all"
      >
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-black shrink-0 ring-2 ring-amber-300/60"
          style={{ backgroundColor: currentUser.avatarColor }}
        >
          {currentUser.name.slice(0, 1).toUpperCase()}
        </div>
        <span className="text-xs font-bold max-w-[110px] truncate flex items-center gap-1.5">
          <Crown size={12} className="text-amber-300 shrink-0" />
          <span>{currentUser.name}</span>
          <span className="hidden sm:inline px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#1DB954] to-amber-300 text-black text-[9px] font-black uppercase">
            PRO
          </span>
        </span>
      </button>

      {accountMenuOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAccountMenuOpen(false)} />
          <div className="absolute right-0 mt-2 w-72 z-50 rounded-2xl bg-[#141821] border border-white/15 shadow-2xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-white/10 bg-gradient-to-br from-[#1DB954]/15 via-transparent to-amber-400/15">
              <div className="text-sm font-extrabold truncate flex items-center gap-2">
                <span>{currentUser.name}</span>
                <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#1DB954] to-amber-300 text-black text-[10px] font-black uppercase tracking-wider">
                  Pulse Premium
                </span>
                {auth.isOwner && (
                  <span className="px-1.5 py-0.5 rounded bg-white/15 text-white text-[10px] font-bold uppercase">
                    Owner
                  </span>
                )}
              </div>
              <div className="text-xs text-neutral-400 truncate mt-0.5">{currentUser.email}</div>
              <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold text-emerald-200">
                <span className="px-2 py-0.5 rounded-md bg-white/10">Ad-Free Audio</span>
                <span className="px-2 py-0.5 rounded-md bg-white/10">MP3 Downloads</span>
                <span className="px-2 py-0.5 rounded-md bg-white/10">Sleep Timer</span>
              </div>
            </div>

            <div className="p-1.5 border-b border-white/10 space-y-0.5">
              {auth.isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setAdminUploadOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-left text-[#1DB954]"
                >
                  <Upload size={15} />
                  <span>Owner Upload Tamil Songs</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setInstallModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 text-xs font-semibold text-left"
              >
                <Download size={15} className="text-[#1DB954]" />
                <span>Download App (iPhone / Android)</span>
              </button>
            </div>

            <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  auth.logout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/10 text-xs text-emerald-300 font-semibold"
              >
                <UserPlus size={15} />
                Create / Switch Account
              </button>
              <button
                type="button"
                onClick={auth.logout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/10 text-sm text-rose-400 font-medium"
              >
                <LogOut size={16} />
                Log Out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="h-screen w-full bg-[#05070b] text-white flex flex-col overflow-hidden select-none">
      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 md:p-2 md:gap-2 pb-[134px] md:pb-[90px]">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col w-64 shrink-0 gap-2">
          <div className="bg-[#0b0f17]/95 border border-white/[0.08] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1DB954] via-emerald-400 to-amber-300 text-black flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(29,185,84,0.35)]">
                  <Disc3 size={20} strokeWidth={2.5} className={player.isPlaying ? 'animate-spin-slow' : ''} />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-sm tracking-tight truncate">
                    pulsemusic.com
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/90">
                    Tamil Soundstage
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={auth.logout}
                title="Log out"
                className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <LogOut size={16} />
              </button>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => handleSelectTab('home')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  activeTab === 'home' && !collectionView
                    ? 'text-white bg-gradient-to-r from-[#1DB954]/20 to-transparent border-l-2 border-[#1DB954]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Home size={20} className={activeTab === 'home' && !collectionView ? 'text-[#1DB954]' : ''} />
                Home
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('search')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  activeTab === 'search' && !collectionView
                    ? 'text-white bg-gradient-to-r from-[#1DB954]/20 to-transparent border-l-2 border-[#1DB954]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Search size={20} className={activeTab === 'search' && !collectionView ? 'text-[#1DB954]' : ''} />
                Search Tamil
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('library')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  activeTab === 'library' && !collectionView
                    ? 'text-white bg-gradient-to-r from-[#1DB954]/20 to-transparent border-l-2 border-[#1DB954]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Library size={20} className={activeTab === 'library' && !collectionView ? 'text-[#1DB954]' : ''} />
                Your Library
              </button>
            </nav>
          </div>

          <div className="flex-1 bg-[#0b0f17]/95 border border-white/[0.08] rounded-2xl p-3 flex flex-col min-h-0">
            <div className="flex items-center justify-between px-2 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                {currentUser.name}&apos;s Library
              </span>
              <div className="flex items-center gap-1">
                {auth.isOwner && (
                  <button
                    type="button"
                    onClick={() => setAdminUploadOpen(true)}
                    title="Owner Upload Tamil Songs"
                    className="p-1.5 rounded-full text-[#1DB954] hover:bg-white/10"
                  >
                    <Upload size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCreatePlaylistOpen(true)}
                  title="Create playlist"
                  className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
              <button
                type="button"
                onClick={() => setCollectionView({ type: 'liked' })}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.06] text-left"
              >
                <div className="w-10 h-10 rounded-md bg-gradient-to-br from-indigo-600 to-purple-400 flex items-center justify-center shrink-0">
                  <Heart size={18} fill="white" className="text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">Liked Songs</div>
                  <div className="text-xs text-neutral-400">{likedTracks.length} songs</div>
                </div>
              </button>

              {player.playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setCollectionView({ type: 'playlist', playlistId: pl.id })}
                  className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.06] text-left"
                >
                  <CoverArt gradient={pl.coverGradient} artworkUrl={pl.artworkUrl} size="xs" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{pl.name}</div>
                    <div className="text-xs text-neutral-400">{pl.trackIds.length} songs</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 bg-[#0a0e15] border border-white/[0.07] md:rounded-2xl overflow-y-auto no-scrollbar relative">
          {collectionView ? (
            renderCollectionDetail()
          ) : activeTab === 'home' ? (
            <div className="pb-8">
              <div className="bg-gradient-to-b from-[#1DB954]/20 via-[#0a0e15]/80 to-[#0a0e15] px-4 sm:px-6 pt-5 pb-4">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="md:hidden w-9 h-9 rounded-xl bg-gradient-to-br from-[#1DB954] to-amber-300 text-black flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(29,185,84,0.35)]">
                      <Disc3 size={19} strokeWidth={2.5} className={player.isPlaying ? 'animate-spin-slow' : ''} />
                    </div>
                    <div className="min-w-0">
                      <div className="md:hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#1DB954]">
                        pulsemusic.com
                      </div>
                      <h1 className="text-xl sm:text-3xl font-black tracking-tight truncate">
                        {getGreeting()},{' '}
                        <span className="bg-gradient-to-r from-white via-emerald-200 to-amber-200 bg-clip-text text-transparent">
                          {currentUser.name}
                        </span>
                      </h1>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!pwa.isInstalled && (
                      <button
                        type="button"
                        onClick={() => {
                          if (pwa.canPromptInstall) {
                            void pwa.triggerInstall();
                          } else {
                            setInstallModalOpen(true);
                          }
                        }}
                        className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Download size={14} className="text-[#1DB954]" />
                        <span className="hidden sm:inline">Get App</span>
                      </button>
                    )}

                    {auth.isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => setAdminUploadOpen(true)}
                          className="px-3 py-1.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <Upload size={14} />
                          <span>Owner Upload</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void player.rescanServerLibrary(true)}
                          title="Rescan Tamil Music Folder"
                          className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <RefreshCw
                            size={14}
                            className={player.isScanningServer ? 'animate-spin' : ''}
                          />
                          <span className="hidden sm:inline">Rescan</span>
                        </button>
                      </>
                    )}

                    {renderUserMenuButton()}
                  </div>
                </div>

                {/* Owner Empty Banner vs Public Listener Empty Banner */}
                {player.allTracks.length === 0 && (
                  <div className="mb-4 rounded-xl bg-white/[0.06] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {auth.isOwner ? (
                      <>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-white flex items-center gap-1.5">
                            <Crown size={15} className="text-[#1DB954]" />
                            <span>Owner Studio — Import Your Tamil Songs</span>
                          </div>
                          <p className="text-xs text-neutral-300">
                            Upload your Tamil MP3 / M4A / FLAC songs into{' '}
                            <code className="text-[#1DB954]">90s Tamil</code>,{' '}
                            <code className="text-[#1DB954]">2K Tamil</code>, or{' '}
                            <code className="text-[#1DB954]">Trending Tamil</code>, or drop files in{' '}
                            <code className="text-[#1DB954]">
                              {player.serverDirectories[0] || 'pulse-music/music'}
                            </code>
                            . Every public listener can stream them free.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setAdminUploadOpen(true)}
                            className="px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-bold flex items-center gap-1.5"
                          >
                            <Upload size={14} />
                            Import Tamil Songs
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-white">
                          Welcome to pulsemusic.com!
                        </div>
                        <p className="text-xs text-neutral-300">
                          The site owner is importing the Tamil music catalog. Check back shortly to
                          stream all Tamil songs free!
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Featured Mass Stage Banner */}
                {player.allTracks.length > 0 && (
                  <div className="mb-4 relative rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#064e3b]/60 via-[#0f172a]/90 to-[#451a03]/50 p-4 sm:p-5 shadow-2xl">
                    <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-amber-400/15 blur-3xl" />
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/40 border border-amber-400/35 text-[11px] font-bold text-amber-300">
                          <Flame size={13} fill="currentColor" />
                          <span>PULSE PREMIUM • {player.allTracks.length.toLocaleString()} FULL TRACKS</span>
                        </div>
                        <h2 className="text-lg sm:text-2xl font-black tracking-tight">
                          90s Gold, 2K Melodies &amp;{' '}
                          <span className="bg-gradient-to-r from-[#1DB954] to-amber-300 bg-clip-text text-transparent">
                            2022–2026 Mass Hits
                          </span>
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShufflePlay(player.allTracks.map((t) => t.id))}
                          className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#1DB954] via-emerald-400 to-amber-300 text-black text-xs font-black flex items-center gap-1.5 shadow-[0_8px_24px_rgba(29,185,84,0.35)] hover:brightness-110 transition active:scale-95"
                        >
                          <Shuffle size={14} />
                          <span>Shuffle All Hits</span>
                        </button>
                        {player.playlists[0] && (
                          <button
                            type="button"
                            onClick={() => {
                              const firstPl = player.playlists[0];
                              if (firstPl.trackIds.length > 0) {
                                player.playTrack(firstPl.trackIds[0], firstPl.trackIds);
                              }
                            }}
                            className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition"
                          >
                            <Play size={13} fill="currentColor" />
                            <span>Play {player.playlists[0].name.split(' ')[0]}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Dynamic Tamil Era / Folder Filter Chips */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setHomeFolderFilter('all');
                      setHomeVisibleCount(60);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                      homeFolderFilter === 'all'
                        ? 'bg-[#1DB954] text-black'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    All Tamil ({player.allTracks.length})
                  </button>
                  {folderCategories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => {
                        setHomeFolderFilter(cat.name);
                        setHomeVisibleCount(60);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                        homeFolderFilter === cat.name
                          ? 'bg-[#1DB954] text-black'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-4 sm:px-6 space-y-7">
                {/* 2-Col Quick Picks Grid */}
                <section className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCollectionView({ type: 'liked' })}
                    className="flex items-center gap-3 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.07] hover:border-[#1DB954]/40 rounded-xl overflow-hidden text-left transition-all"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-500 flex items-center justify-center shrink-0">
                      <Heart size={20} fill="white" className="text-white" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold truncate pr-2">Liked Songs</span>
                  </button>

                  {player.playlists.slice(0, 5).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setCollectionView({ type: 'playlist', playlistId: pl.id })}
                      className="flex items-center gap-3 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.07] hover:border-[#1DB954]/40 rounded-xl overflow-hidden text-left transition-all"
                    >
                      <CoverArt
                        gradient={pl.coverGradient}
                        artworkUrl={pl.artworkUrl}
                        size="sm"
                        className="rounded-none"
                      />
                      <span className="text-xs sm:text-sm font-bold truncate pr-2">{pl.name}</span>
                    </button>
                  ))}
                </section>

                {/* Playlists Carousel */}
                {player.playlists.length > 0 && (
                  <section>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-lg sm:text-xl font-black tracking-tight flex items-center gap-2">
                        <Sparkles size={18} className="text-amber-400" />
                        <span>Tamil Playlists</span>
                      </h2>
                    </div>
                    <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2">
                      {player.playlists.map((pl) => (
                        <div
                          key={pl.id}
                          onClick={() => setCollectionView({ type: 'playlist', playlistId: pl.id })}
                          className="w-38 sm:w-46 shrink-0 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] hover:border-[#1DB954]/45 hover:shadow-[0_12px_30px_rgba(29,185,84,0.12)] transition-all cursor-pointer group"
                        >
                          <div className="relative mb-3">
                            <CoverArt
                              gradient={pl.coverGradient}
                              artworkUrl={pl.artworkUrl}
                              size="lg"
                              className="w-full h-32 sm:h-40"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (pl.trackIds.length > 0) {
                                  player.playTrack(pl.trackIds[0], pl.trackIds);
                                }
                              }}
                              aria-label={`Play ${pl.name}`}
                              className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-gradient-to-br from-[#1DB954] to-amber-300 text-black flex items-center justify-center shadow-xl opacity-95 sm:opacity-0 sm:group-hover:opacity-100 translate-y-0 sm:translate-y-1 sm:group-hover:translate-y-0 transition-all"
                            >
                              <Play size={18} fill="currentColor" className="ml-0.5" />
                            </button>
                          </div>
                          <div className="font-bold text-sm truncate">{pl.name}</div>
                          <div className="text-xs text-neutral-400 line-clamp-2 mt-0.5">
                            {pl.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Tamil Track List */}
                <section>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                      {homeFolderFilter === 'all' ? 'All Tamil Songs' : homeFolderFilter}
                    </h2>
                    <span className="text-xs text-neutral-400">
                      {filteredHomeTracks.length} songs
                    </span>
                  </div>

                  {filteredHomeTracks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-8 text-center space-y-3">
                      <Music2 size={28} className="mx-auto text-[#1DB954]" />
                      <p className="text-sm font-semibold">No Tamil songs uploaded yet</p>
                      {auth.isOwner && (
                        <button
                          type="button"
                          onClick={() => setAdminUploadOpen(true)}
                          className="px-4 py-2 rounded-full bg-[#1DB954] text-black font-bold text-xs"
                        >
                          Owner Upload Tamil Songs
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1 -mx-2">
                      {filteredHomeTracks.slice(0, homeVisibleCount).map((track, idx) => (
                        <TrackRow
                          key={track.id}
                          track={track}
                          index={idx}
                          isActive={player.currentTrackId === track.id}
                          isPlaying={player.isPlaying}
                          isLiked={player.likedIds.includes(track.id)}
                          onPlay={() =>
                            player.playTrack(
                              track.id,
                              filteredHomeTracks.map((t) => t.id),
                            )
                          }
                          onTogglePlay={player.togglePlay}
                          onToggleLike={() => player.toggleLike(track.id)}
                          onAddToQueue={() => player.addToQueue(track.id)}
                          onOpenAddToPlaylist={() => setPlaylistModalTrack(track)}
                          onRemove={
                            auth.isOwner && track.canDelete
                              ? () => void player.deleteServerTrack(track.id)
                              : undefined
                          }
                          removeLabel="Delete from catalog"
                        />
                      ))}
                      {homeVisibleCount < filteredHomeTracks.length && (
                        <div className="pt-4 text-center">
                          <button
                            type="button"
                            onClick={() => setHomeVisibleCount((c) => c + 60)}
                            className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold"
                          >
                            Load More Songs ({Math.min(homeVisibleCount, filteredHomeTracks.length)} /{' '}
                            {filteredHomeTracks.length})
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : activeTab === 'search' ? (
            <div className="px-4 sm:px-6 py-5 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Search Tamil Songs
                </h1>
                {renderUserMenuButton()}
              </div>

              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchVisibleCount(60);
                  }}
                  placeholder="Search Tamil songs, Anirudh, A.R. Rahman, Ilaiyaraaja, 90s, 2K..."
                  className="w-full bg-white text-black placeholder:text-neutral-600 rounded-full pl-11 pr-10 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1DB954]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-600 hover:text-black"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {!searchQuery.trim() && (
                <section>
                  <h2 className="text-base font-bold mb-3">Browse Tamil Eras &amp; Composers</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {GENRE_CARDS.map((card) => (
                      <button
                        key={card.name}
                        type="button"
                        onClick={() => setSearchQuery(card.name)}
                        className="h-24 rounded-xl p-3.5 text-left font-bold text-sm sm:text-base relative overflow-hidden hover:brightness-110 transition"
                        style={{ backgroundColor: card.color }}
                      >
                        <span className="relative z-10">{card.name}</span>
                        <Disc3
                          size={54}
                          className="absolute -right-3 -bottom-3 text-black/25 rotate-12"
                        />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-bold">
                    {searchQuery.trim()
                      ? `Results (${searchResults.length})`
                      : `All Tamil Songs (${searchResults.length})`}
                  </h2>
                </div>
                {searchResults.length === 0 ? (
                  <p className="text-sm text-neutral-400 py-8 text-center">
                    No matching Tamil songs found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-1 -mx-2">
                    {searchResults.slice(0, searchVisibleCount).map((track, idx) => (
                      <TrackRow
                        key={track.id}
                        track={track}
                        index={idx}
                        isActive={player.currentTrackId === track.id}
                        isPlaying={player.isPlaying}
                        isLiked={player.likedIds.includes(track.id)}
                        onPlay={() =>
                          player.playTrack(
                            track.id,
                            searchResults.map((t) => t.id),
                          )
                        }
                        onTogglePlay={player.togglePlay}
                        onToggleLike={() => player.toggleLike(track.id)}
                        onAddToQueue={() => player.addToQueue(track.id)}
                        onOpenAddToPlaylist={() => setPlaylistModalTrack(track)}
                      />
                    ))}
                    {searchVisibleCount < searchResults.length && (
                      <div className="pt-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSearchVisibleCount((c) => c + 60)}
                          className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold"
                        >
                          Load More Results ({searchVisibleCount} / {searchResults.length})
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="px-4 sm:px-6 py-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Your Library</h1>
                <div className="flex items-center gap-2">
                  {auth.isOwner && (
                    <button
                      type="button"
                      onClick={() => setAdminUploadOpen(true)}
                      className="px-3 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-bold flex items-center gap-1.5"
                    >
                      <Upload size={14} />
                      <span className="hidden sm:inline">Owner Upload</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCreatePlaylistOpen(true)}
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20"
                    aria-label="Create playlist"
                  >
                    <Plus size={18} />
                  </button>
                  {renderUserMenuButton()}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setCollectionView({ type: 'liked' })}
                  className="w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-white/[0.06] text-left"
                >
                  <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-400 flex items-center justify-center shrink-0">
                    <Heart size={24} fill="white" className="text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-base">Liked Songs</div>
                    <div className="text-xs text-neutral-400">
                      Playlist • {likedTracks.length} songs
                    </div>
                  </div>
                </button>

                {player.playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setCollectionView({ type: 'playlist', playlistId: pl.id })}
                    className="w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-white/[0.06] text-left"
                  >
                    <CoverArt gradient={pl.coverGradient} artworkUrl={pl.artworkUrl} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-base truncate">{pl.name}</div>
                      <div className="text-xs text-neutral-400 truncate">
                        {pl.isCustom ? 'Your Playlist' : 'Tamil Collection'} • {pl.trackIds.length}{' '}
                        songs
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>

        {queueOpen && (
          <aside className="hidden md:flex w-80 shrink-0 rounded-xl overflow-hidden border border-white/10">
            <QueuePanel
              currentTrack={player.currentTrack}
              isPlaying={player.isPlaying}
              userQueueTracks={player.userQueueTracks}
              upcomingContextTracks={player.upcomingContextTracks}
              onPlayTrack={(id) => player.playTrack(id)}
              onRemoveFromUserQueue={player.removeFromUserQueue}
              onClearUserQueue={player.clearUserQueue}
              onClose={() => setQueueOpen(false)}
            />
          </aside>
        )}
      </div>

      <PlayerChrome
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        currentTrack={player.currentTrack}
        isPlaying={player.isPlaying}
        isLoadingTrack={player.isLoadingTrack}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
        shuffle={player.shuffle}
        repeatMode={player.repeatMode}
        isLiked={player.currentTrackId ? player.likedIds.includes(player.currentTrackId) : false}
        queueOpen={queueOpen}
        onTogglePlay={player.togglePlay}
        onNext={player.nextTrack}
        onPrev={player.prevTrack}
        onSeek={player.seek}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeat}
        onToggleLike={() => player.currentTrackId && player.toggleLike(player.currentTrackId)}
        onOpenNowPlaying={() => setNowPlayingOpen(true)}
        onToggleQueue={() => setQueueOpen((q) => !q)}
      />

      <NowPlayingModal
        isOpen={nowPlayingOpen}
        currentTrack={player.currentTrack}
        isPlaying={player.isPlaying}
        isLoadingTrack={player.isLoadingTrack}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
        shuffle={player.shuffle}
        repeatMode={player.repeatMode}
        playbackRate={player.playbackRate}
        sleepMinutesLeft={player.sleepMinutesLeft}
        isLiked={player.currentTrackId ? player.likedIds.includes(player.currentTrackId) : false}
        userQueueTracks={player.userQueueTracks}
        upcomingContextTracks={player.upcomingContextTracks}
        onClose={() => setNowPlayingOpen(false)}
        onTogglePlay={player.togglePlay}
        onNext={player.nextTrack}
        onPrev={player.prevTrack}
        onSeek={player.seek}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onCycleSleepTimer={player.cycleSleepTimer}
        onCyclePlaybackRate={player.cyclePlaybackRate}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeat}
        onToggleLike={() => player.currentTrackId && player.toggleLike(player.currentTrackId)}
        onAddToQueue={(id) => player.addToQueue(id)}
        onOpenAddToPlaylist={setPlaylistModalTrack}
        onPlayTrack={(id) => player.playTrack(id)}
        onRemoveFromUserQueue={player.removeFromUserQueue}
        onClearUserQueue={player.clearUserQueue}
      />

      {auth.isOwner && (
        <AdminUploadModal
          isOpen={adminUploadOpen}
          uploadDir={player.serverUploadDir}
          onClose={() => setAdminUploadOpen(false)}
          onAutoImport={player.autoImportTamilCatalog}
          onUploadFiles={player.uploadToServer}
        />
      )}

      <InstallAppModal
        isOpen={installModalOpen}
        canPromptInstall={pwa.canPromptInstall}
        isInstalled={pwa.isInstalled}
        isIos={pwa.isIos}
        isAndroid={pwa.isAndroid}
        isSecureContext={pwa.isSecureContext}
        onTriggerInstall={pwa.triggerInstall}
        onClose={() => setInstallModalOpen(false)}
      />

      <AddToPlaylistModal
        track={playlistModalTrack}
        playlists={player.playlists}
        onClose={() => setPlaylistModalTrack(null)}
        onAddTrack={(playlistId, trackId) => player.addTrackToPlaylist(playlistId, trackId)}
        onCreatePlaylist={(name) => player.createPlaylist(name)}
      />

      {createPlaylistOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setCreatePlaylistOpen(false)}
        >
          <form
            onSubmit={handleCreatePlaylistSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#242424] rounded-2xl border border-white/10 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">New Tamil Playlist</h3>
              <button
                type="button"
                onClick={() => setCreatePlaylistOpen(false)}
                className="p-1 text-neutral-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="My 90s & 2K Favorites"
              className="w-full bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#1DB954]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreatePlaylistOpen(false)}
                className="px-4 py-2 rounded-full text-sm font-semibold text-neutral-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newPlaylistName.trim()}
                className="px-5 py-2 rounded-full bg-[#1DB954] text-black text-sm font-bold disabled:opacity-40"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {player.toast && (
        <div className="fixed bottom-36 md:bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#2e77d0] text-white text-xs font-semibold shadow-xl pointer-events-none">
          {player.toast}
        </div>
      )}
    </div>
  );
}
