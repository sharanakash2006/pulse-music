export type TrackSource = 'server' | 'local';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  genre: string;
  coverGradient: [string, string];
  coverAccent: string;
  artworkUrl?: string;
  source: TrackSource;
  audioUrl?: string;
  canDelete?: boolean;
  addedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverGradient: [string, string];
  artworkUrl?: string;
  trackIds: string[];
  isCustom?: boolean;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type NavTab = 'home' | 'search' | 'library';
