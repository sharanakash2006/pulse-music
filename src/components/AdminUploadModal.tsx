import { CheckCircle2, FolderOpen, FolderUp, Server, Sparkles, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';

interface AdminUploadModalProps {
  isOpen: boolean;
  uploadDir: string;
  onClose: () => void;
  onAutoImport: () => Promise<number>;
  onUploadFiles: (
    files: FileList | File[],
    folderName: string,
    onProgress: (done: number, total: number) => void,
  ) => Promise<number>;
}

const PRESET_FOLDERS = [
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

export function AdminUploadModal({
  isOpen,
  uploadDir,
  onClose,
  onAutoImport,
  onUploadFiles,
}: AdminUploadModalProps) {
  const [folderName, setFolderName] = useState('Tamil Hits');
  const [isUploading, setIsUploading] = useState(false);
  const [isAutoImporting, setIsAutoImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadedCount, setUploadedCount] = useState<number | null>(null);
  const [autoImportedCount, setAutoImportedCount] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const filesRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleAutoImport = async () => {
    if (isAutoImporting || isUploading) return;
    setIsAutoImporting(true);
    setAutoImportedCount(null);
    try {
      const count = await onAutoImport();
      setAutoImportedCount(count);
    } finally {
      setIsAutoImporting(false);
    }
  };

  const startUpload = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0 || isUploading) return;
    setIsUploading(true);
    setUploadedCount(null);
    setProgress({ done: 0, total: fileList.length });
    try {
      const count = await onUploadFiles(fileList, folderName.trim() || 'Tamil Hits', (done, total) => {
        setProgress({ done, total });
      });
      setUploadedCount(count);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#1c1c1c] border border-white/10 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={filesRef}
          type="file"
          accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a,.aac,.opus"
          multiple
          className="hidden"
          onChange={(e) => {
            void startUpload(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={folderRef}
          type="file"
          webkitdirectory=""
          multiple
          className="hidden"
          onChange={(e) => {
            void startUpload(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#1DB954] text-black flex items-center justify-center">
              <Server size={17} />
            </div>
            <div>
              <h3 className="font-bold text-base">Owner Tamil Music Studio</h3>
              <p className="text-xs text-neutral-400">
                Import Tamil songs once — every public user listens free
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* 1-Click Free Tamil Auto-Importer */}
          <div className="rounded-xl bg-[#1DB954]/10 border border-[#1DB954]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#1DB954] flex items-center gap-1.5">
                <Sparkles size={14} />
                <span>Auto-Import Free Tamil Audio (Archive.org + Audius)</span>
              </div>
              <p className="text-[11px] text-neutral-300">
                Refresh 500+ full-length free-to-stream Tamil songs across 90s, 2K &amp; composer playlists.
              </p>
            </div>
            <button
              type="button"
              disabled={isAutoImporting || isUploading}
              onClick={() => void handleAutoImport()}
              className="px-3.5 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-bold shrink-0 disabled:opacity-50"
            >
              {isAutoImporting ? 'Importing...' : 'Sync Free Catalog'}
            </button>
          </div>

          {!isAutoImporting && autoImportedCount !== null && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/25 rounded-xl px-3.5 py-2.5">
              <CheckCircle2 size={16} />
              <span>Synced {autoImportedCount} full Tamil songs to pulsemusic.com!</span>
            </div>
          )}

          {/* Folder / Playlist Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-300">
              Target Playlist / Folder Name
            </label>
            <input
              type="text"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="e.g. Anirudh, A.R. Rahman, Tamil Hits"
              className="w-full bg-[#262626] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#1DB954]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRESET_FOLDERS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFolderName(preset)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    folderName === preset
                      ? 'bg-[#1DB954] text-black'
                      : 'bg-white/10 text-neutral-300 hover:bg-white/20'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void startUpload(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center space-y-3 transition-colors ${
              isDragging
                ? 'border-[#1DB954] bg-[#1DB954]/10'
                : 'border-white/15 bg-white/[0.03]'
            }`}
          >
            <FolderUp size={34} className="mx-auto text-[#1DB954]" />
            <div>
              <p className="text-sm font-bold">
                Drop Tamil MP3, M4A, FLAC, WAV, or OGG files here
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">
                Reads song title, artist, album art &amp; full duration automatically.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => filesRef.current?.click()}
                className="px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Upload size={14} />
                Select Song Files
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => folderRef.current?.click()}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
              >
                <FolderOpen size={14} />
                Upload Entire Folder
              </button>
            </div>
          </div>

          {isUploading && progress && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span>Uploading to server folder &ldquo;{folderName || 'Tamil Hits'}&rdquo;...</span>
                <span className="text-[#1DB954]">
                  {progress.done} / {progress.total}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#1DB954] transition-all"
                  style={{
                    width: `${progress.total > 0 ? (progress.done / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {!isUploading && uploadedCount !== null && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1DB954] bg-[#1DB954]/10 border border-[#1DB954]/25 rounded-xl px-3.5 py-2.5">
              <CheckCircle2 size={16} />
              <span>
                Uploaded {uploadedCount} full {uploadedCount === 1 ? 'song' : 'songs'} — now
                available to every user!
              </span>
            </div>
          )}

          <p className="text-[11px] text-neutral-500 truncate">
            Server music folder: <code>{uploadDir || 'pulse-music/music'}</code>
          </p>
        </div>
      </div>
    </div>
  );
}
