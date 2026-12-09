import type { Track } from '../types/music';

const LOCAL_PALETTES: Array<{ gradient: [string, string]; accent: string }> = [
  { gradient: ['#14532d', '#15803d'], accent: '#4ade80' },
  { gradient: ['#1e3a8a', '#2563eb'], accent: '#60a5fa' },
  { gradient: ['#581c87', '#9333ea'], accent: '#c084fc' },
  { gradient: ['#881337', '#e11d48'], accent: '#fb7185' },
  { gradient: ['#78350f', '#d97706'], accent: '#fbbf24' },
  { gradient: ['#134e4a', '#0d9488'], accent: '#2dd4bf' },
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function readAudioDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    const cleanup = () => {
      audio.removeAttribute('src');
      audio.load();
    };
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(0);
    };
    audio.src = objectUrl;
  });
}

/** Parse a local audio file picked by the user into a playable device Track */
export async function parseLocalAudioFile(file: File): Promise<Track> {
  const objectUrl = URL.createObjectURL(file);
  const duration = await readAudioDuration(objectUrl);
  const baseName = file.name.replace(/\.[^/.]+$/, '').trim();

  let artist = 'Local Upload';
  let title = baseName || 'Untitled Track';
  if (baseName.includes(' - ')) {
    const [maybeArtist, ...rest] = baseName.split(' - ');
    if (maybeArtist.trim() && rest.join(' - ').trim()) {
      artist = maybeArtist.trim();
      title = rest.join(' - ').trim();
    }
  }

  const palette = LOCAL_PALETTES[hashString(baseName) % LOCAL_PALETTES.length];

  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    artist,
    album: 'Local Files',
    duration,
    genre: 'Local Files',
    coverGradient: palette.gradient,
    coverAccent: palette.accent,
    source: 'local',
    audioUrl: objectUrl,
    addedAt: Date.now(),
  };
}
