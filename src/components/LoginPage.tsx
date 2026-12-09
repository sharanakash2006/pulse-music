import {
  ArrowRight,
  Disc3,
  Download,
  Flame,
  Headphones,
  Lock,
  Mail,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { InstallAppModal } from './InstallAppModal';

interface LoginPageProps {
  onLogin: (
    email: string,
    password: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onRegister: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

const FEATURED_TAGS = [
  'Trending (2022–2026)',
  '90s Tamil Gold',
  '2K Tamil Hits',
  'Ilaiyaraaja',
  'A.R. Rahman',
  'Anirudh',
  'Yuvan',
  'Harris Jayaraj',
];

export function LoginPage({ onLogin, onRegister }: LoginPageProps) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const pwa = usePwaInstall();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const result =
        mode === 'login' ? await onLogin(email, password) : await onRegister(name, email, password);
      if (!result.ok) {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#05070b] text-white overflow-y-auto overflow-x-hidden flex items-center justify-center px-4 py-8 sm:px-8">
      {/* Ambient Concert Stage Spotlights */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-aurora absolute -top-36 -left-24 w-[460px] h-[460px] rounded-full bg-[#1DB954]/25 blur-[130px]" />
        <div className="animate-aurora absolute -bottom-36 -right-24 w-[460px] h-[460px] rounded-full bg-amber-500/20 blur-[140px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[420px] rounded-full bg-rose-600/10 blur-[160px]" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Bold Mass Stage Hero */}
        <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#1DB954] shadow-[0_0_10px_#1DB954]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
              pulsemusic.com • Tamil Soundstage
            </span>
          </div>

          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-4">
            <div className="relative w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-[#1DB954] via-emerald-400 to-amber-400 text-black flex items-center justify-center shadow-[0_0_40px_rgba(29,185,84,0.45)]">
              <Disc3 size={34} strokeWidth={2.3} className="animate-spin-slow" />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#090d14] border border-white/15 flex items-center justify-center text-amber-400">
                <Flame size={13} fill="currentColor" />
              </span>
            </div>

            <div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.06]">
                PURE{' '}
                <span className="bg-gradient-to-r from-[#1DB954] via-emerald-300 to-amber-300 bg-clip-text text-transparent">
                  TAMIL MASS
                </span>{' '}
                VIBES.
              </h1>
              <p className="text-sm sm:text-base text-neutral-300 mt-2.5 max-w-md mx-auto lg:mx-0">
                Stream <strong className="text-white">2,400+ full-length Tamil songs</strong> across
                90s gold, 2K melodies, and 2022–2026 chartbusters — zero ads, zero 30s previews.
              </p>
            </div>
          </div>

          {/* Live Stage Equalizer Bar */}
          <div className="flex items-end justify-center lg:justify-start gap-1.5 h-8 pt-1">
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-1" />
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-2" />
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-3" />
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-4" />
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-2" />
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-1" />
            <span className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] to-amber-300 animate-eq-3" />
            <span className="ml-2 text-xs font-semibold text-neutral-400 self-center flex items-center gap-1.5">
              <Headphones size={14} className="text-[#1DB954]" />
              Full MP3 Audio • Saved Per Account
            </span>
          </div>

          {/* Composer & Era Showcase Chips */}
          <div className="flex flex-wrap justify-center lg:justify-start gap-2">
            {FEATURED_TAGS.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-semibold text-neutral-200 backdrop-blur-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Frosted Glass Auth Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto space-y-4">
          <div className="relative rounded-3xl bg-[#0d1118]/90 backdrop-blur-2xl border border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden">
            {/* Top Neon Accent Line */}
            <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-[#1DB954] to-amber-400" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-1.5">
                  <Sparkles size={16} className="text-amber-400" />
                  <span>{mode === 'signup' ? 'Join Pulse Premium' : 'Welcome Back'}</span>
                </h2>
                <p className="text-xs text-neutral-400">
                  {mode === 'signup'
                    ? 'Free account includes full songs, MP3 downloads & zero ads'
                    : 'Sign in to access your Premium library & playlists'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400/20 to-[#1DB954]/20 border border-amber-400/40 text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0">
                Premium Free
              </span>
            </div>

            <div className="grid grid-cols-2 bg-black/60 p-1 rounded-full border border-white/10 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  mode === 'signup'
                    ? 'bg-gradient-to-r from-[#1DB954] to-emerald-400 text-black shadow-[0_0_20px_rgba(29,185,84,0.4)]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Sign Up Free
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-[#1DB954] to-emerald-400 text-black shadow-[0_0_20px_rgba(29,185,84,0.4)]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Log In
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Your Name
                  </label>
                  <div className="relative">
                    <User
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full bg-white/[0.06] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#1DB954] focus:bg-white/[0.09] transition-colors"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#1DB954] focus:bg-white/[0.09] transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#1DB954] focus:bg-white/[0.09] transition-colors"
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#1DB954] via-emerald-400 to-amber-300 hover:brightness-110 text-black font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_10px_30px_rgba(29,185,84,0.35)] transition active:scale-[0.98] disabled:opacity-60"
              >
                {mode === 'login' ? (
                  <>
                    <span>{submitting ? 'Logging in...' : 'Enter Stage & Listen'}</span>
                    <ArrowRight size={17} />
                  </>
                ) : (
                  <>
                    <UserPlus size={17} />
                    <span>{submitting ? 'Creating account...' : 'Create Free Account'}</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <button
            type="button"
            onClick={() => setInstallOpen(true)}
            className="w-full py-3 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-neutral-200 flex items-center justify-center gap-2 backdrop-blur-md transition-colors"
          >
            <Download size={15} className="text-[#1DB954]" />
            <span>Install App for iPhone &amp; Android</span>
          </button>
        </div>
      </div>

      <InstallAppModal
        isOpen={installOpen}
        canPromptInstall={pwa.canPromptInstall}
        isInstalled={pwa.isInstalled}
        isIos={pwa.isIos}
        isAndroid={pwa.isAndroid}
        isSecureContext={pwa.isSecureContext}
        onTriggerInstall={pwa.triggerInstall}
        onClose={() => setInstallOpen(false)}
      />
    </div>
  );
}
