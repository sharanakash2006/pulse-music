import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseLocalAudioFile } from '../audio/synthEngine';
import {
  deleteLocalTrackFromDb,
  loadLocalTracksFromDb,
  saveLocalTrackToDb,
} from '../storage/localAudioDb';
import type { Playlist, RepeatMode, Track } from '../types/music';

function volumeKey(userId: string | null) {
  return `pulse_${userId || 'guest'}_volume_v1`;
}

function shuffleArray<T>(items: T[], pinFirst?: T): T[] {
  const rest = pinFirst !== undefined ? items.filter((x) => x !== pinFirst) : [...items];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return pinFirst !== undefined ? [pinFirst, ...rest] : rest;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function useMusicPlayer(userId: string | null, authToken: string | null) {
  const [serverTracks, setServerTracks] = useState<Track[]>([]);
  const [serverPlaylists, setServerPlaylists] = useState<Playlist[]>([]);
  const [serverDirectories, setServerDirectories] = useState<string[]>([]);
  const [serverUploadDir, setServerUploadDir] = useState<string>('');
  const [isScanningServer, setIsScanningServer] = useState(false);

  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>([]);
  const [userLibLoaded, setUserLibLoaded] = useState(false);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState<number>(() => {
    const saved = loadJson<number>(volumeKey(userId), 0.85);
    return Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : 0.85;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);

  const [contextQueue, setContextQueue] = useState<string[]>([]);
  const [shuffledQueue, setShuffledQueue] = useState<string[]>([]);
  const [userQueue, setUserQueue] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRequestRef = useRef(0);
  const loadedTrackIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const localTracksRef = useRef<Track[]>([]);
  localTracksRef.current = localTracks;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const advanceTrackRef = useRef<(fromEnded: boolean) => void>(() => {});

  const rescanServerLibrary = useCallback(
    async (notify = false) => {
      setIsScanningServer(true);
      try {
        let rawTracks: Array<{
          id: string;
          title: string;
          artist: string;
          album: string;
          duration?: number;
          folderGroup: string;
          coverGradient: [string, string];
          coverAccent: string;
          artworkUrl?: string;
          audioUrl: string;
          canDelete?: boolean;
          addedAt: number;
        }> = [];
        let loadedFromServer = false;

        try {
          const res = await fetch('/api/local-library');
          if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
            const data = (await res.json()) as {
              directories: string[];
              uploadDir?: string;
              tracks: typeof rawTracks;
            };
            setServerDirectories(data.directories || []);
            if (data.uploadDir) setServerUploadDir(data.uploadDir);
            rawTracks = data.tracks || [];
            loadedFromServer = true;
          }
        } catch {
          // fallback to static catalog below
        }

        if (!loadedFromServer) {
          const staticRes = await fetch('./static-catalog.json');
          if (!staticRes.ok) return;
          rawTracks = (await staticRes.json()) as typeof rawTracks;
        }

        const mapped: Track[] = rawTracks.map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist,
          album: t.album,
          duration: t.duration ?? 0,
          genre: t.folderGroup || 'All Tamil',
          coverGradient: t.coverGradient,
          coverAccent: t.coverAccent,
          artworkUrl: t.artworkUrl,
          source: 'server',
          audioUrl: t.audioUrl,
          canDelete: t.canDelete,
          addedAt: t.addedAt,
        }));
        setServerTracks(mapped);

        const groups = new Map<string, string[]>();
        for (const tr of mapped) {
          const list = groups.get(tr.genre) || [];
          list.push(tr.id);
          groups.set(tr.genre, list);
        }

        const playlistOrder = [
          'Trending Tamil (2022–2026)',
          '90s Tamil Hits',
          '2K Tamil Hits',
          'A.R. Rahman Hits',
          'Ilaiyaraaja Classics',
          'Anirudh Ravichander',
          'Harris Jayaraj Melodies',
          'Yuvan Shankar Raja',
          'G.V. Prakash & Modern Tamil',
        ];

        const autoPlaylists: Playlist[] = [];
        const sortedGroups = Array.from(groups.entries()).sort(([a], [b]) => {
          const ia = playlistOrder.indexOf(a);
          const ib = playlistOrder.indexOf(b);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.localeCompare(b);
        });

        for (const [folderName, ids] of sortedGroups) {
          const uniqueIds = Array.from(new Set(ids));
          const first = mapped.find((m) => m.id === uniqueIds[0]);
          autoPlaylists.push({
            id: `srv-folder-${folderName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            name: folderName,
            description: `${uniqueIds.length} unique Tamil songs • ${folderName}`,
            coverGradient: first?.coverGradient || ['#1e1b4b', '#4338ca'],
            artworkUrl: first?.artworkUrl,
            trackIds: uniqueIds,
          });
        }
        setServerPlaylists(autoPlaylists);

        if (mapped.length > 0) {
          setCurrentTrackId((prev) => prev ?? mapped[0].id);
          setDuration((prev) => prev || mapped[0].duration);
          setContextQueue((prev) => (prev.length > 0 ? prev : mapped.map((t) => t.id)));
          setShuffledQueue((prev) => (prev.length > 0 ? prev : mapped.map((t) => t.id)));
        }

        if (notify) {
          showToast(
            mapped.length > 0
              ? `Loaded ${mapped.length} Tamil songs`
              : 'No Tamil audio files found in music folder yet',
          );
        }
      } catch {
        // ignore
      } finally {
        setIsScanningServer(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    void rescanServerLibrary(false);
  }, [rescanServerLibrary]);

  // Load user's server-saved likes & playlists + local IndexedDB tracks
  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    loadedTrackIdRef.current = null;
    setIsPlaying(false);
    setCurrentTime(0);
    setUserQueue([]);
    setHistory([]);
    setUserLibLoaded(false);

    localTracksRef.current.forEach((t) => {
      if (t.audioUrl) URL.revokeObjectURL(t.audioUrl);
    });
    setLocalTracks([]);

    const savedVol = loadJson<number>(volumeKey(userId), 0.85);
    setVolumeState(Number.isFinite(savedVol) ? Math.min(1, Math.max(0, savedVol)) : 0.85);

    if (!userId || !authToken) {
      setLikedIds([]);
      setCustomPlaylists([]);
      return;
    }

    loadLocalTracksFromDb(userId)
      .then((tracks) => {
        if (!cancelled) setLocalTracks(tracks);
      })
      .catch(() => {});

    const staticLibKey = `pulse_static_lib_${userId}_v1`;
    if (authToken.startsWith('static-')) {
      const saved = loadJson<{ likedIds?: string[]; playlists?: Playlist[] }>(staticLibKey, {});
      if (!cancelled) {
        setLikedIds(Array.isArray(saved.likedIds) ? saved.likedIds : []);
        setCustomPlaylists(Array.isArray(saved.playlists) ? saved.playlists : []);
        setUserLibLoaded(true);
      }
    } else {
      fetch('/api/user/library', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as { likedIds?: string[]; playlists?: Playlist[] };
          if (!cancelled) {
            setLikedIds(Array.isArray(data.likedIds) ? data.likedIds : []);
            setCustomPlaylists(Array.isArray(data.playlists) ? data.playlists : []);
            setUserLibLoaded(true);
          }
        })
        .catch(() => {
          if (!cancelled) setUserLibLoaded(true);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [userId, authToken]);

  // Persist user's likes & playlists to server or static localStorage
  useEffect(() => {
    if (!userId || !authToken || !userLibLoaded) return;
    if (authToken.startsWith('static-')) {
      try {
        localStorage.setItem(
          `pulse_static_lib_${userId}_v1`,
          JSON.stringify({ likedIds, playlists: customPlaylists }),
        );
      } catch {
        // ignore
      }
      return;
    }
    void fetch('/api/user/library', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ likedIds, playlists: customPlaylists }),
    }).catch(() => {});
  }, [userId, authToken, userLibLoaded, likedIds, customPlaylists]);

  useEffect(() => {
    if (!userId) return;
    try {
      localStorage.setItem(volumeKey(userId), JSON.stringify(volume));
    } catch {
      // ignore
    }
  }, [userId, volume]);

  const allTracks = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of [...serverTracks, ...localTracks]) {
      if (!map.has(t.id)) map.set(t.id, t);
    }
    return Array.from(map.values());
  }, [serverTracks, localTracks]);

  const trackMap = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of allTracks) map.set(t.id, t);
    return map;
  }, [allTracks]);

  const playlists = useMemo(
    () => [...customPlaylists, ...serverPlaylists],
    [customPlaylists, serverPlaylists],
  );

  const currentTrack = currentTrackId ? trackMap.get(currentTrackId) ?? null : null;

  const stateRef = useRef({
    currentTrackId,
    repeatMode,
    shuffle,
    contextQueue,
    shuffledQueue,
    userQueue,
    history,
    trackMap,
    isPlaying,
  });
  stateRef.current = {
    currentTrackId,
    repeatMode,
    shuffle,
    contextQueue,
    shuffledQueue,
    userQueue,
    history,
    trackMap,
    isPlaying,
  };

  const loadAndPlayTrack = useCallback(async (track: Track, autoPlay: boolean) => {
    const audio = audioRef.current;
    if (!audio || !track.audioUrl) return;

    const reqId = ++playRequestRef.current;
    setCurrentTrackId(track.id);
    setCurrentTime(0);
    setDuration(track.duration);
    setIsLoadingTrack(true);

    try {
      if (loadedTrackIdRef.current !== track.id || audio.src !== track.audioUrl) {
        audio.src = track.audioUrl;
        loadedTrackIdRef.current = track.id;
      }
      audio.currentTime = 0;

      if (autoPlay) {
        await audio.play();
        if (reqId === playRequestRef.current) setIsPlaying(true);
      }
    } catch {
      if (reqId === playRequestRef.current) setIsPlaying(false);
    } finally {
      if (reqId === playRequestRef.current) setIsLoadingTrack(false);
    }
  }, []);

  const playTrack = useCallback(
    (trackId: string, newContextIds?: string[]) => {
      const { trackMap: map, currentTrackId: prevId, shuffle: isShuffled } = stateRef.current;
      const track = map.get(trackId);
      if (!track) return;

      if (prevId && prevId !== trackId) {
        setHistory((h) => [...h.slice(-29), prevId]);
      }

      if (newContextIds && newContextIds.length > 0) {
        const unique = Array.from(new Set(newContextIds));
        setContextQueue(unique);
        setShuffledQueue(isShuffled ? shuffleArray(unique, trackId) : unique);
      } else if (!stateRef.current.contextQueue.includes(trackId)) {
        const updated = [...stateRef.current.contextQueue, trackId];
        setContextQueue(updated);
        setShuffledQueue(isShuffled ? shuffleArray(updated, trackId) : updated);
      }

      void loadAndPlayTrack(track, true);
    },
    [loadAndPlayTrack],
  );

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    const { currentTrackId: id, trackMap: map } = stateRef.current;
    if (!audio || !id) return;
    const track = map.get(id);
    if (!track) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    if (loadedTrackIdRef.current !== track.id || !audio.src) {
      await loadAndPlayTrack(track, true);
      return;
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [isPlaying, loadAndPlayTrack]);

  const advanceTrack = useCallback(
    (fromEndedEvent: boolean) => {
      const {
        currentTrackId: currId,
        repeatMode: rep,
        shuffle: isShuf,
        contextQueue: ctx,
        shuffledQueue: shufQ,
        userQueue: uq,
        trackMap: map,
      } = stateRef.current;

      if (fromEndedEvent && rep === 'one' && currId && audioRef.current) {
        audioRef.current.currentTime = 0;
        void audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
        return;
      }

      if (uq.length > 0) {
        const [nextId, ...rest] = uq;
        setUserQueue(rest);
        const nextTrackObj = map.get(nextId);
        if (nextTrackObj) {
          if (currId) setHistory((h) => [...h.slice(-29), currId]);
          void loadAndPlayTrack(nextTrackObj, true);
          return;
        }
      }

      const order = (isShuf ? shufQ : ctx).filter((id) => map.has(id));
      if (order.length === 0) return;

      const idx = currId ? order.indexOf(currId) : -1;
      const nextIdx = idx + 1;

      if (nextIdx < order.length) {
        const nextObj = map.get(order[nextIdx]);
        if (nextObj) {
          if (currId) setHistory((h) => [...h.slice(-29), currId]);
          void loadAndPlayTrack(nextObj, true);
        }
      } else if (rep === 'all') {
        const nextObj = map.get(order[0]);
        if (nextObj) {
          if (currId) setHistory((h) => [...h.slice(-29), currId]);
          void loadAndPlayTrack(nextObj, true);
        }
      } else {
        setIsPlaying(false);
        if (audioRef.current) audioRef.current.currentTime = 0;
        setCurrentTime(0);
      }
    },
    [loadAndPlayTrack],
  );
  advanceTrackRef.current = advanceTrack;

  const nextTrack = useCallback(() => {
    advanceTrack(false);
  }, [advanceTrack]);

  const prevTrack = useCallback(() => {
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const {
      history: hist,
      currentTrackId: currId,
      shuffle: isShuf,
      contextQueue: ctx,
      shuffledQueue: shufQ,
      repeatMode: rep,
      trackMap: map,
    } = stateRef.current;

    if (hist.length > 0) {
      const prevId = hist[hist.length - 1];
      const prevObj = map.get(prevId);
      if (prevObj) {
        setHistory((h) => h.slice(0, -1));
        void loadAndPlayTrack(prevObj, true);
        return;
      }
    }

    const order = (isShuf ? shufQ : ctx).filter((id) => map.has(id));
    if (order.length === 0) return;
    const idx = currId ? order.indexOf(currId) : 0;
    const prevIdx = idx - 1 >= 0 ? idx - 1 : rep === 'all' ? order.length - 1 : 0;
    const target = map.get(order[prevIdx]);
    if (target) void loadAndPlayTrack(target, true);
  }, [loadAndPlayTrack]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = isMuted ? 0 : volume;
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => advanceTrackRef.current(true);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setIsPlaying(false);
      setIsLoadingTrack(false);
      showToast('Stream unavailable for this track — try the next song.');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate, currentTrackId]);

  useEffect(() => {
    if (!sleepEndsAt) {
      setSleepMinutesLeft(null);
      return;
    }
    const updateRemaining = () => {
      const msLeft = sleepEndsAt - Date.now();
      if (msLeft <= 0) {
        audioRef.current?.pause();
        setIsPlaying(false);
        setSleepEndsAt(null);
        setSleepMinutesLeft(null);
        showToast('Sleep timer ended — playback paused');
        return;
      }
      setSleepMinutesLeft(Math.ceil(msLeft / 60000));
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 5000);
    return () => window.clearInterval(timer);
  }, [sleepEndsAt, showToast]);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: currentTrack.artworkUrl
        ? [{ src: currentTrack.artworkUrl, sizes: '600x600', type: 'image/jpeg' }]
        : undefined,
    });
    navigator.mediaSession.setActionHandler('play', () => void togglePlay());
    navigator.mediaSession.setActionHandler('pause', () => void togglePlay());
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack());
    navigator.mediaSession.setActionHandler('previoustrack', () => prevTrack());
  }, [currentTrack, togglePlay, nextTrack, prevTrack]);

  const seek = useCallback((seconds: number) => {
    const clamped = Math.max(0, seconds);
    setCurrentTime(clamped);
    if (audioRef.current && loadedTrackIdRef.current) {
      audioRef.current.currentTime = clamped;
    }
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((m) => !m);
  }, []);

  const cycleSleepTimer = useCallback(() => {
    const steps = [15, 30, 60];
    if (!sleepEndsAt || sleepMinutesLeft === null) {
      setSleepEndsAt(Date.now() + 15 * 60000);
      showToast('Sleep timer set for 15 min');
      return;
    }
    const nextStep = steps.find((m) => m > sleepMinutesLeft + 2);
    if (nextStep) {
      setSleepEndsAt(Date.now() + nextStep * 60000);
      showToast(`Sleep timer set for ${nextStep} min`);
    } else {
      setSleepEndsAt(null);
      showToast('Sleep timer off');
    }
  }, [sleepEndsAt, sleepMinutesLeft, showToast]);

  const cyclePlaybackRate = useCallback(() => {
    const rates = [1, 1.15, 1.25, 0.85];
    setPlaybackRate((prev) => {
      const idx = rates.indexOf(prev);
      const next = rates[(idx + 1) % rates.length];
      showToast(`Playback speed: ${next}x`);
      return next;
    });
  }, [showToast]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev;
      if (next) {
        setShuffledQueue(
          shuffleArray(stateRef.current.contextQueue, stateRef.current.currentTrackId ?? undefined),
        );
      }
      showToast(next ? 'Shuffle enabled' : 'Shuffle disabled');
      return next;
    });
  }, [showToast]);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      const label =
        next === 'off' ? 'Repeat off' : next === 'all' ? 'Repeat all' : 'Repeat current track';
      showToast(label);
      return next;
    });
  }, [showToast]);

  const addToQueue = useCallback(
    (trackId: string) => {
      const t = stateRef.current.trackMap.get(trackId);
      setUserQueue((q) => [...q, trackId]);
      if (t) showToast(`Added "${t.title}" to queue`);
    },
    [showToast],
  );

  const removeFromUserQueue = useCallback((index: number) => {
    setUserQueue((q) => q.filter((_, i) => i !== index));
  }, []);

  const clearUserQueue = useCallback(() => {
    setUserQueue([]);
    showToast('Cleared upcoming queue');
  }, [showToast]);

  const toggleLike = useCallback((trackId: string) => {
    setLikedIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [trackId, ...prev],
    );
  }, []);

  const uploadLocalFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter(
        (f) => f.type.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a|aac|opus)$/i.test(f.name),
      );
      if (files.length === 0) {
        showToast('Please select valid audio files (MP3, WAV, FLAC, M4A, OGG)');
        return [];
      }

      const parsed = await Promise.all(
        files.map(async (file) => {
          const track = await parseLocalAudioFile(file);
          if (userId) {
            await saveLocalTrackToDb(userId, track, file).catch(() => {});
          }
          return track;
        }),
      );

      setLocalTracks((prev) => [...parsed, ...prev]);

      const newIds = parsed.map((t) => t.id);
      setContextQueue((prev) => [...newIds, ...prev]);
      setShuffledQueue((prev) => [...newIds, ...prev]);

      showToast(
        parsed.length === 1
          ? `Added "${parsed[0].title}" to your device library`
          : `Added ${parsed.length} songs to your device library`,
      );
      return parsed;
    },
    [showToast, userId],
  );

  const uploadToServer = useCallback(
    async (
      fileList: FileList | File[],
      folderName: string,
      onProgress?: (done: number, total: number) => void,
    ): Promise<number> => {
      if (!authToken) {
        showToast('Owner login required to import songs.');
        return 0;
      }

      const files = Array.from(fileList).filter(
        (f) => f.type.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a|aac|opus|webm)$/i.test(f.name),
      );
      if (files.length === 0) {
        showToast('No supported audio files selected.');
        return 0;
      }

      let uploaded = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const url = `/api/admin/upload?filename=${encodeURIComponent(file.name)}&folder=${encodeURIComponent(folderName)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            Authorization: `Bearer ${authToken}`,
          },
          body: file,
        });
        if (res.ok) uploaded++;
        onProgress?.(i + 1, files.length);
      }

      await rescanServerLibrary(false);
      showToast(
        uploaded === 1
          ? `Published 1 Tamil song to "${folderName}"`
          : `Published ${uploaded} Tamil songs to "${folderName}"`,
      );
      return uploaded;
    },
    [authToken, rescanServerLibrary, showToast],
  );

  const autoImportTamilCatalog = useCallback(async (): Promise<number> => {
    if (!authToken) {
      showToast('Owner login required to auto-import songs.');
      return 0;
    }
    setIsScanningServer(true);
    try {
      const res = await fetch('/api/admin/auto-import', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; importedCount?: number; error?: string };
      if (!res.ok) {
        showToast(data.error || 'Auto-import failed');
        return 0;
      }
      await rescanServerLibrary(false);
      const count = data.importedCount ?? 0;
      showToast(`Imported ${count} full free Tamil songs!`);
      return count;
    } catch {
      showToast('Auto-import failed');
      return 0;
    } finally {
      setIsScanningServer(false);
    }
  }, [authToken, rescanServerLibrary, showToast]);

  const deleteServerTrack = useCallback(
    async (trackId: string) => {
      if (!authToken) return;
      const res = await fetch(`/api/admin/track/${encodeURIComponent(trackId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await rescanServerLibrary(false);
        showToast('Removed song from public catalog');
      } else {
        showToast('Only Owner can delete catalog songs');
      }
    },
    [authToken, rescanServerLibrary, showToast],
  );

  const removeLocalTrack = useCallback((trackId: string) => {
    void deleteLocalTrackFromDb(trackId).catch(() => {});
    setLocalTracks((prev) => {
      const target = prev.find((t) => t.id === trackId);
      if (target?.audioUrl) URL.revokeObjectURL(target.audioUrl);
      return prev.filter((t) => t.id !== trackId);
    });
    setLikedIds((prev) => prev.filter((id) => id !== trackId));
    setUserQueue((prev) => prev.filter((id) => id !== trackId));
  }, []);

  const createPlaylist = useCallback(
    (name: string, description = 'Personal Tamil playlist') => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const gradients: [string, string][] = [
        ['#166534', '#065f46'],
        ['#4338ca', '#1e1b4b'],
        ['#9d174d', '#581c87'],
        ['#b45309', '#7c2d12'],
      ];
      const pl: Playlist = {
        id: `pl-custom-${Date.now()}`,
        name: trimmed,
        description,
        coverGradient: gradients[customPlaylists.length % gradients.length],
        trackIds: [],
        isCustom: true,
      };
      setCustomPlaylists((prev) => [pl, ...prev]);
      showToast(`Created playlist "${trimmed}"`);
      return pl;
    },
    [customPlaylists.length, showToast],
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setCustomPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.trackIds.includes(trackId)) return pl;
          return { ...pl, trackIds: [...pl.trackIds, trackId] };
        }),
      );
      const pl = customPlaylists.find((p) => p.id === playlistId);
      if (pl) showToast(`Added to "${pl.name}"`);
    },
    [customPlaylists, showToast],
  );

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setCustomPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
          : pl,
      ),
    );
  }, []);

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setCustomPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast('Playlist deleted');
    },
    [showToast],
  );

  const upcomingContextTracks = useMemo(() => {
    const order = (shuffle ? shuffledQueue : contextQueue).filter((id) => trackMap.has(id));
    if (!currentTrackId) return order.map((id) => trackMap.get(id)!);
    const idx = order.indexOf(currentTrackId);
    if (idx === -1) return order.map((id) => trackMap.get(id)!);
    const after = order.slice(idx + 1);
    const wrapped = repeatMode === 'all' ? order.slice(0, idx) : [];
    return [...after, ...wrapped].map((id) => trackMap.get(id)!).filter(Boolean);
  }, [shuffle, shuffledQueue, contextQueue, currentTrackId, repeatMode, trackMap]);

  const userQueueTracks = useMemo(
    () => userQueue.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t)),
    [userQueue, trackMap],
  );

  return {
    allTracks,
    serverTracks,
    serverDirectories,
    serverUploadDir,
    isScanningServer,
    localTracks,
    trackMap,
    playlists,
    likedIds,
    currentTrack,
    currentTrackId,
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
    userQueueTracks,
    upcomingContextTracks,
    toast,
    rescanServerLibrary,
    uploadToServer,
    autoImportTamilCatalog,
    deleteServerTrack,
    playTrack,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    cycleSleepTimer,
    cyclePlaybackRate,
    toggleShuffle,
    cycleRepeat,
    addToQueue,
    removeFromUserQueue,
    clearUserQueue,
    toggleLike,
    uploadLocalFiles,
    removeLocalTrack,
    createPlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    deletePlaylist,
  };
}
