import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseFile } from 'music-metadata';
import type { Plugin } from 'vite';
import {
  fetchFreeTamilCatalog,
  proxyRemoteAudioStream,
  type RemoteTrackEntry,
} from './tamilAutoImporter';

const AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.m4a',
  '.flac',
  '.wav',
  '.ogg',
  '.aac',
  '.opus',
  '.webm',
]);

const MIME_TYPES: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.aac': 'audio/aac',
  '.opus': 'audio/opus',
  '.webm': 'audio/webm',
};

const PALETTES: Array<{ gradient: [string, string]; accent: string }> = [
  { gradient: ['#14532d', '#16a34a'], accent: '#4ade80' },
  { gradient: ['#1e1b4b', '#4338ca'], accent: '#818cf8' },
  { gradient: ['#7f1d1d', '#dc2626'], accent: '#f87171' },
  { gradient: ['#831843', '#db2777'], accent: '#f472b6' },
  { gradient: ['#78350f', '#d97706'], accent: '#fbbf24' },
  { gradient: ['#0c4a6e', '#0284c7'], accent: '#38bdf8' },
];

const AVATAR_COLORS = ['#1DB954', '#6366f1', '#ec4899', '#f59e0b', '#06b6d4', '#8b5cf6'];

export interface ServerTrackMeta {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  folderGroup: string;
  coverGradient: [string, string];
  coverAccent: string;
  artworkUrl?: string;
  audioUrl: string;
  canDelete: boolean;
  addedAt: number;
}

interface InternalEntry {
  meta: ServerTrackMeta;
  filePath: string;
  ext: string;
  mtimeMs: number;
  size: number;
  picture?: { data: Uint8Array; format: string };
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'user';
  avatarColor: string;
  passwordHash: string;
  createdAt: number;
}

interface StoredUserLibrary {
  likedIds: string[];
  playlists: Array<{
    id: string;
    name: string;
    description: string;
    coverGradient: [string, string];
    trackIds: string[];
    isCustom: true;
  }>;
}

interface PulseDatabase {
  tokenSecret: string;
  users: StoredUser[];
  libraries: Record<string, StoredUserLibrary>;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(payload: { userId: string; role: 'owner' | 'user'; exp: number }, secret: string) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(
  token: string | undefined,
  secret: string,
): { userId: string; role: 'owner' | 'user' } | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      userId: string;
      role: 'owner' | 'user';
      exp: number;
    };
    if (!data.userId || Date.now() > data.exp) return null;
    return { userId: data.userId, role: data.role };
  } catch {
    return null;
  }
}

function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    plan: 'premium' as const,
    avatarColor: u.avatarColor,
    createdAt: u.createdAt,
  };
}

function hashNumber(str: string): number {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h1 ^= str.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return h1 >>> 0;
}

function hashId(str: string): string {
  return hashNumber(str).toString(36);
}

function sanitizeSegment(raw: string, fallback: string): string {
  const cleaned = path
    .basename(raw)
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  return cleaned || fallback;
}

function parseFileName(fileName: string, folderName: string): { title: string; artist: string } {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/^\d+[\s._-]+/, '').trim();
  if (base.includes(' - ')) {
    const [left, ...right] = base.split(' - ');
    if (left.trim() && right.join(' - ').trim()) {
      return { artist: left.trim(), title: right.join(' - ').trim() };
    }
  }
  return {
    artist: folderName !== 'All Tamil' ? folderName : 'Tamil Music',
    title: base || fileName,
  };
}

function walkAudioFiles(
  rootDir: string,
  currentDir: string,
  results: Array<{ filePath: string; relFolder: string; mtimeMs: number; size: number }>,
  depth = 0,
) {
  if (depth > 5) return;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkAudioFiles(rootDir, fullPath, results, depth + 1);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!AUDIO_EXTENSIONS.has(ext)) continue;
      const rel = path.relative(rootDir, currentDir);
      const topFolder = rel && rel !== '.' ? rel.split(path.sep)[0] : 'All Tamil';
      try {
        const stat = fs.statSync(fullPath);
        results.push({
          filePath: fullPath,
          relFolder: topFolder,
          mtimeMs: stat.mtimeMs,
          size: stat.size,
        });
      } catch {
        // ignore
      }
    }
  }
}

function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve((raw ? JSON.parse(raw) : {}) as T);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function createLocalMusicPlugin(projectRoot: string): Plugin {
  const projectMusicDir = path.resolve(projectRoot, 'music');
  const userMusicDir = path.resolve(os.homedir(), 'Music');
  const dbPath = path.resolve(projectRoot, 'data', 'pulse-db.json');
  const remoteCatalogPath = path.resolve(projectRoot, 'data', 'remote-catalog.json');

  const entryMap = new Map<string, InternalEntry>();
  const metaCache = new Map<string, InternalEntry>();
  const remoteMap = new Map<string, RemoteTrackEntry>();

  const loadRemoteCatalog = () => {
    if (!fs.existsSync(remoteCatalogPath)) return;
    try {
      const items = JSON.parse(fs.readFileSync(remoteCatalogPath, 'utf8')) as RemoteTrackEntry[];
      if (Array.isArray(items)) {
        remoteMap.clear();
        for (const item of items) {
          if (item?.id) remoteMap.set(item.id, item);
        }
      }
    } catch {
      // ignore corrupted cache
    }
  };

  const saveRemoteCatalog = () => {
    fs.mkdirSync(path.dirname(remoteCatalogPath), { recursive: true });
    fs.writeFileSync(
      remoteCatalogPath,
      JSON.stringify(Array.from(remoteMap.values()), null, 2),
      'utf8',
    );
  };

  loadRemoteCatalog();

  let inFlightImport: Promise<number> | null = null;
  const runAutoImport = async (): Promise<number> => {
    if (inFlightImport) return inFlightImport;
    inFlightImport = (async () => {
      try {
        const fetched = await fetchFreeTamilCatalog();
        remoteMap.clear();
        for (const item of fetched) {
          remoteMap.set(item.id, item);
        }
        saveRemoteCatalog();
        return remoteMap.size;
      } finally {
        inFlightImport = null;
      }
    })();
    return inFlightImport;
  };

  const loadDb = (): PulseDatabase => {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    if (fs.existsSync(dbPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8')) as PulseDatabase;
        if (parsed.tokenSecret && Array.isArray(parsed.users)) {
          return parsed;
        }
      } catch {
        // recreate below
      }
    }

    const initial: PulseDatabase = {
      tokenSecret: crypto.randomBytes(32).toString('hex'),
      users: [
        {
          id: 'owner-1',
          name: 'Owner',
          email: 'owner@pulsemusic.com',
          role: 'owner',
          avatarColor: '#1DB954',
          passwordHash: hashPassword('owner123'),
          createdAt: Date.now(),
        },
      ],
      libraries: {},
    };
    fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  };

  let db = loadDb();
  const saveDb = () => {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  };

  const getAuthUser = (req: IncomingMessage): StoredUser | null => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = verifyToken(token, db.tokenSecret);
    if (!verified) return null;
    return db.users.find((u) => u.id === verified.userId) ?? null;
  };

  const getWatchedDirs = () => {
    const dirs = [projectMusicDir];
    if (userMusicDir !== projectMusicDir && fs.existsSync(userMusicDir)) {
      dirs.push(userMusicDir);
    }
    return dirs;
  };

  const scanLibrary = async (): Promise<ServerTrackMeta[]> => {
    const collected: Array<{ filePath: string; relFolder: string; mtimeMs: number; size: number }> =
      [];

    for (const dir of getWatchedDirs()) {
      if (fs.existsSync(dir)) {
        walkAudioFiles(dir, dir, collected);
      }
    }

    const nextEntryMap = new Map<string, InternalEntry>();
    const seenPaths = new Set<string>();

    for (const item of collected) {
      const normalized = path.resolve(item.filePath);
      if (seenPaths.has(normalized)) continue;
      seenPaths.add(normalized);

      const cacheKey = `${normalized}::${item.mtimeMs}::${item.size}`;
      const cached = metaCache.get(cacheKey);
      if (cached) {
        nextEntryMap.set(cached.meta.id, cached);
        continue;
      }

      const ext = path.extname(normalized).toLowerCase();
      const id = `srv-${hashId(normalized)}-${Math.abs(normalized.length)}`;
      const fallback = parseFileName(path.basename(normalized), item.relFolder);
      let title = fallback.title;
      let artist = fallback.artist;
      let album = item.relFolder === 'All Tamil' ? 'Tamil Songs' : item.relFolder;
      let duration = 0;
      let picture: { data: Uint8Array; format: string } | undefined;

      try {
        const parsed = await parseFile(normalized, { duration: true, skipCovers: false });
        if (parsed.common.title?.trim()) title = parsed.common.title.trim();
        if (parsed.common.artist?.trim()) artist = parsed.common.artist.trim();
        if (parsed.common.album?.trim()) album = parsed.common.album.trim();
        if (parsed.format.duration && Number.isFinite(parsed.format.duration)) {
          duration = Math.round(parsed.format.duration);
        }
        const pic = parsed.common.picture?.[0];
        if (pic && pic.data?.length) {
          picture = { data: pic.data, format: pic.format || 'image/jpeg' };
        }
      } catch {
        // Fallback cleanly to filename metadata
      }

      const palette = PALETTES[hashNumber(title) % PALETTES.length];
      const isManaged = normalized.startsWith(projectMusicDir + path.sep);

      const entry: InternalEntry = {
        filePath: normalized,
        ext,
        mtimeMs: item.mtimeMs,
        size: item.size,
        picture,
        meta: {
          id,
          title,
          artist,
          album,
          duration,
          folderGroup: item.relFolder,
          coverGradient: palette.gradient,
          coverAccent: palette.accent,
          artworkUrl: picture ? `/api/artwork/${encodeURIComponent(id)}` : undefined,
          audioUrl: `/api/stream/${encodeURIComponent(id)}`,
          canDelete: isManaged,
          addedAt: Math.round(item.mtimeMs),
        },
      };

      metaCache.set(cacheKey, entry);
      nextEntryMap.set(id, entry);
    }

    entryMap.clear();
    for (const [k, v] of nextEntryMap.entries()) entryMap.set(k, v);

    const localMeta = Array.from(entryMap.values()).map((e) => e.meta);
    const remoteMeta: ServerTrackMeta[] = Array.from(remoteMap.values()).map((r) => ({
      id: r.id,
      title: r.title,
      artist: r.artist,
      album: r.album,
      duration: r.duration,
      folderGroup: r.folderGroup,
      coverGradient: r.coverGradient,
      coverAccent: r.coverAccent,
      artworkUrl: r.artworkUrl,
      audioUrl: `/api/remote-stream/${encodeURIComponent(r.id)}`,
      canDelete: true,
      addedAt: r.addedAt,
    }));

    return [...localMeta, ...remoteMeta].sort((a, b) => b.addedAt - a.addedAt);
  };

  const handleRequest = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    const urlStr = req.url || '';
    const parsedUrl = new URL(urlStr, 'http://localhost');
    const pathname = parsedUrl.pathname;

    // --- Auth Endpoints ---
    if (pathname === '/api/auth/register' && req.method === 'POST') {
      try {
        const body = await readJsonBody<{ name?: string; email?: string; password?: string }>(req);
        const name = (body.name || '').trim();
        const email = (body.email || '').trim().toLowerCase();
        const password = body.password || '';

        if (!name) return sendJson(res, 400, { error: 'Please enter your name.' });
        if (!email || !email.includes('@')) {
          return sendJson(res, 400, { error: 'Please enter a valid email address.' });
        }
        if (password.length < 4) {
          return sendJson(res, 400, { error: 'Password must be at least 4 characters.' });
        }
        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          return sendJson(res, 409, { error: 'An account with this email already exists.' });
        }

        const newUser: StoredUser = {
          id: `user-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          name,
          email,
          role: 'user', // Public registrations are always standard listeners
          avatarColor: AVATAR_COLORS[db.users.length % AVATAR_COLORS.length],
          passwordHash: hashPassword(password),
          createdAt: Date.now(),
        };
        db.users.push(newUser);
        db.libraries[newUser.id] = { likedIds: [], playlists: [] };
        saveDb();

        const token = signToken(
          { userId: newUser.id, role: newUser.role, exp: Date.now() + 30 * 86400 * 1000 },
          db.tokenSecret,
        );
        return sendJson(res, 201, { token, user: toPublicUser(newUser) });
      } catch {
        return sendJson(res, 400, { error: 'Invalid request body.' });
      }
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      try {
        const body = await readJsonBody<{ email?: string; password?: string }>(req);
        const email = (body.email || '').trim().toLowerCase();
        const password = body.password || '';
        const user = db.users.find((u) => u.email.toLowerCase() === email);
        if (!user || !verifyPassword(password, user.passwordHash)) {
          return sendJson(res, 401, { error: 'Invalid email or password.' });
        }
        const token = signToken(
          { userId: user.id, role: user.role, exp: Date.now() + 30 * 86400 * 1000 },
          db.tokenSecret,
        );
        return sendJson(res, 200, { token, user: toPublicUser(user) });
      } catch {
        return sendJson(res, 400, { error: 'Invalid request body.' });
      }
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, { user: toPublicUser(user) });
    }

    // --- Per-User Library Persistence ---
    if (pathname === '/api/user/library' && req.method === 'GET') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const lib = db.libraries[user.id] || { likedIds: [], playlists: [] };
      return sendJson(res, 200, lib);
    }

    if (pathname === '/api/user/library' && req.method === 'PUT') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      try {
        const body = await readJsonBody<Partial<StoredUserLibrary>>(req);
        db.libraries[user.id] = {
          likedIds: Array.isArray(body.likedIds) ? body.likedIds : [],
          playlists: Array.isArray(body.playlists) ? body.playlists : [],
        };
        saveDb();
        return sendJson(res, 200, { ok: true });
      } catch {
        return sendJson(res, 400, { error: 'Invalid library payload' });
      }
    }

    // --- Public Tamil Song Library & Streaming ---
    if (pathname === '/api/local-library' && req.method === 'GET') {
      if (remoteMap.size === 0 && !fs.existsSync(remoteCatalogPath)) {
        await runAutoImport();
      }
      const tracks = await scanLibrary();
      return sendJson(res, 200, {
        directories: getWatchedDirs(),
        uploadDir: projectMusicDir,
        tracks,
      });
    }

    // --- Owner-Only Auto-Import Free Tamil Catalog ---
    if (pathname === '/api/admin/auto-import' && req.method === 'POST') {
      const user = getAuthUser(req);
      if (!user || user.role !== 'owner') {
        return sendJson(res, 403, { error: 'Owner account login required to import songs.' });
      }
      try {
        const importedCount = await runAutoImport();
        const tracks = await scanLibrary();
        return sendJson(res, 200, { ok: true, importedCount, count: tracks.length, tracks });
      } catch (err) {
        return sendJson(res, 500, { error: String(err) });
      }
    }

    // --- Owner-Only Upload & Delete ---
    if (pathname === '/api/admin/upload' && req.method === 'POST') {
      const user = getAuthUser(req);
      if (!user || user.role !== 'owner') {
        return sendJson(res, 403, { error: 'Owner account login required to upload songs.' });
      }

      const rawFilename = parsedUrl.searchParams.get('filename') || `track-${Date.now()}.mp3`;
      const rawFolder = parsedUrl.searchParams.get('folder') || '';
      const safeFilename = sanitizeSegment(rawFilename, `track-${Date.now()}.mp3`);
      const ext = path.extname(safeFilename).toLowerCase();

      if (!AUDIO_EXTENSIONS.has(ext)) {
        return sendJson(res, 400, { error: 'Unsupported audio file format.' });
      }

      const safeFolder = rawFolder.trim() ? sanitizeSegment(rawFolder, 'Tamil Hits') : '';
      const targetDir = safeFolder ? path.join(projectMusicDir, safeFolder) : projectMusicDir;
      fs.mkdirSync(targetDir, { recursive: true });
      const targetPath = path.join(targetDir, safeFilename);

      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', async () => {
        try {
          const buffer = Buffer.concat(chunks);
          fs.writeFileSync(targetPath, buffer);
          const tracks = await scanLibrary();
          return sendJson(res, 200, { ok: true, count: tracks.length, tracks });
        } catch (err) {
          return sendJson(res, 500, { error: String(err) });
        }
      });
      return;
    }

    if (pathname.startsWith('/api/admin/track/') && req.method === 'DELETE') {
      const user = getAuthUser(req);
      if (!user || user.role !== 'owner') {
        return sendJson(res, 403, { error: 'Owner account login required to delete songs.' });
      }

      const id = decodeURIComponent(pathname.slice('/api/admin/track/'.length));
      if (remoteMap.has(id)) {
        remoteMap.delete(id);
        saveRemoteCatalog();
        const tracks = await scanLibrary();
        return sendJson(res, 200, { ok: true, tracks });
      }

      if (entryMap.size === 0) await scanLibrary();
      const entry = entryMap.get(id);
      if (!entry || !entry.meta.canDelete) {
        return sendJson(res, 404, { error: 'Managed track not found' });
      }
      try {
        if (fs.existsSync(entry.filePath)) {
          fs.unlinkSync(entry.filePath);
        }
        const tracks = await scanLibrary();
        return sendJson(res, 200, { ok: true, tracks });
      } catch (err) {
        return sendJson(res, 500, { error: String(err) });
      }
    }

    if (pathname.startsWith('/api/remote-stream/') && req.method === 'GET') {
      const rawId = decodeURIComponent(pathname.slice('/api/remote-stream/'.length));
      const remoteEntry = remoteMap.get(rawId);
      if (!remoteEntry) {
        res.statusCode = 404;
        res.end('Remote audio track not found');
        return;
      }
      await proxyRemoteAudioStream(remoteEntry, req, res);
      return;
    }

    if (pathname.startsWith('/api/artwork/')) {
      const rawId = decodeURIComponent(pathname.slice('/api/artwork/'.length));
      if (entryMap.size === 0) await scanLibrary();
      const entry = entryMap.get(rawId);
      if (!entry?.picture) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', entry.picture.format);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.end(Buffer.from(entry.picture.data));
      return;
    }

    if (pathname.startsWith('/api/stream/')) {
      const rawId = decodeURIComponent(pathname.slice('/api/stream/'.length));
      if (entryMap.size === 0) await scanLibrary();
      const entry = entryMap.get(rawId);

      if (!entry || !fs.existsSync(entry.filePath)) {
        res.statusCode = 404;
        res.end('Audio file not found');
        return;
      }

      const stat = fs.statSync(entry.filePath);
      const totalSize = stat.size;
      const contentType = MIME_TYPES[entry.ext] || 'application/octet-stream';
      const range = req.headers.range;

      if (range) {
        const match = /bytes=(\d*)-(\d*)/.exec(range);
        const start = match?.[1] ? parseInt(match[1], 10) : 0;
        const end = match?.[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;

        if (start >= totalSize || end < start) {
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${totalSize}`);
          res.end();
          return;
        }

        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Content-Length', end - start + 1);
        res.setHeader('Content-Type', contentType);
        fs.createReadStream(entry.filePath, { start, end }).pipe(res);
        return;
      }

      res.statusCode = 200;
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Length', totalSize);
      res.setHeader('Content-Type', contentType);
      fs.createReadStream(entry.filePath).pipe(res);
      return;
    }

    next();
  };

  return {
    name: 'pulse-local-music-server',
    configureServer(server) {
      if (!fs.existsSync(projectMusicDir)) {
        fs.mkdirSync(projectMusicDir, { recursive: true });
      }
      server.middlewares.use((req, res, next) => {
        void handleRequest(req, res, next);
      });
    },
    configurePreviewServer(server) {
      if (!fs.existsSync(projectMusicDir)) {
        fs.mkdirSync(projectMusicDir, { recursive: true });
      }
      server.middlewares.use((req, res, next) => {
        void handleRequest(req, res, next);
      });
    },
  };
}
