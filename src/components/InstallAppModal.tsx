import { CheckCircle2, Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';

interface InstallAppModalProps {
  isOpen: boolean;
  canPromptInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isSecureContext: boolean;
  onTriggerInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function InstallAppModal({
  isOpen,
  canPromptInstall,
  isInstalled,
  isIos,
  isAndroid,
  isSecureContext,
  onTriggerInstall,
  onClose,
}: InstallAppModalProps) {
  const [platform, setPlatform] = useState<'android' | 'iphone'>(
    isIos && !isAndroid ? 'iphone' : 'android',
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#1c1c1c] border border-white/10 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <img
              src="/icons/icon-192.png"
              alt="pulsemusic.com"
              className="w-9 h-9 rounded-xl border border-white/10"
            />
            <div>
              <h3 className="font-bold text-base">Download pulsemusic.com</h3>
              <p className="text-xs text-neutral-400">Install as a Mobile &amp; Desktop App</p>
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

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {isInstalled && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/30 text-xs font-semibold text-[#1DB954]">
              <CheckCircle2 size={18} />
              <span>pulsemusic.com is already installed as an app on this device!</span>
            </div>
          )}

          {!isSecureContext && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
              <div className="font-bold">HTTPS required for phones</div>
              <p>
                iPhone and Android browsers only enable standalone app installation over{' '}
                <strong>HTTPS</strong> (or <code>localhost</code> on PC). Deploy the{' '}
                <code>dist/</code> folder to Vercel, Netlify, or Cloudflare Pages to install it on
                any iPhone or Android over HTTPS.
              </p>
            </div>
          )}

          {canPromptInstall && (
            <button
              type="button"
              onClick={async () => {
                const ok = await onTriggerInstall();
                if (ok) onClose();
              }}
              className="w-full py-3 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
            >
              <Download size={18} />
              <span>Install pulsemusic.com Now</span>
            </button>
          )}

          {/* Platform Switcher */}
          <div className="grid grid-cols-2 bg-black/50 p-1 rounded-full border border-white/5">
            <button
              type="button"
              onClick={() => setPlatform('android')}
              className={`py-2 rounded-full text-xs font-bold transition-colors ${
                platform === 'android'
                  ? 'bg-[#1DB954] text-black'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Android (Chrome)
            </button>
            <button
              type="button"
              onClick={() => setPlatform('iphone')}
              className={`py-2 rounded-full text-xs font-bold transition-colors ${
                platform === 'iphone'
                  ? 'bg-[#1DB954] text-black'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              iPhone / iPad (Safari)
            </button>
          </div>

          {platform === 'android' ? (
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3 text-xs text-neutral-300">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Smartphone size={16} className="text-[#1DB954]" />
                <span>Install on Android (Chrome)</span>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-neutral-300">
                <li>
                  Open <strong>pulsemusic.com</strong> in <strong>Google Chrome</strong> on Android.
                </li>
                <li className="flex items-start gap-1.5">
                  <span>
                    Tap <strong>Install App</strong> above, or tap the Chrome menu{' '}
                    <MoreVertical size={13} className="inline text-white" /> (top right).
                  </span>
                </li>
                <li>
                  Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) →{' '}
                  <strong>Install</strong>.
                </li>
              </ol>
              <p className="text-[11px] text-neutral-400">
                Android installs pulsemusic.com as a real full-screen app with its own launcher icon.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3 text-xs text-neutral-300">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Smartphone size={16} className="text-[#1DB954]" />
                <span>Install on iPhone / iPad (Safari)</span>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-neutral-300">
                <li>
                  Open <strong>pulsemusic.com</strong> in <strong>Safari</strong> (iOS only enables
                  Home Screen app install inside Safari).
                </li>
                <li>
                  Tap the <strong>Share</strong> button{' '}
                  <Share size={13} className="inline text-[#1DB954]" /> at the bottom of Safari.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>{' '}
                  <PlusSquare size={13} className="inline text-[#1DB954]" /> → <strong>Add</strong>.
                </li>
              </ol>
              <p className="text-[11px] text-neutral-400">
                pulsemusic.com will appear on your iPhone Home Screen and launch full-screen like a
                native app.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
