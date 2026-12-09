import type { Track } from '../types/music';

const DB_NAME = 'pulse_local_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export interface StoredLocalTrackRecord {
  id: string;
  userId: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  genre: string;
  coverGradient: [string, string];
  coverAccent: string;
  addedAt: number;
  fileName: string;
  blob: Blob;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('userId', 'userId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalTrackToDb(userId: string, track: Track, file: File): Promise<void> {
  const db = await openDatabase();
  const record: StoredLocalTrackRecord = {
    id: track.id,
    userId,
    title: track.title,
    artist: track.artist,
    album: track.album,
    duration: track.duration,
    genre: track.genre,
    coverGradient: track.coverGradient,
    coverAccent: track.coverAccent,
    addedAt: track.addedAt,
    fileName: file.name,
    blob: file,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadLocalTracksFromDb(userId: string): Promise<Track[]> {
  const db = await openDatabase();
  const records = await new Promise<StoredLocalTrackRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const index = tx.objectStore(STORE_NAME).index('userId');
    const req = index.getAll(userId);
    req.onsuccess = () => resolve((req.result as StoredLocalTrackRecord[]) || []);
    req.onerror = () => reject(req.error);
  });
  db.close();

  return records
    .sort((a, b) => b.addedAt - a.addedAt)
    .map((rec) => ({
      id: rec.id,
      title: rec.title,
      artist: rec.artist,
      album: rec.album,
      duration: rec.duration,
      genre: rec.genre,
      coverGradient: rec.coverGradient,
      coverAccent: rec.coverAccent,
      source: 'local',
      audioUrl: URL.createObjectURL(rec.blob),
      addedAt: rec.addedAt,
    }));
}

export async function deleteLocalTrackFromDb(trackId: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(trackId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
