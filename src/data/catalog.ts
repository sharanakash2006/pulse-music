export const GENRE_CARDS = [
  { name: 'Trending Tamil (2022–2026)', color: '#be123c' },
  { name: '90s Tamil Hits', color: '#b45309' },
  { name: '2K Tamil Hits', color: '#4338ca' },
  { name: 'A.R. Rahman Hits', color: '#0369a1' },
  { name: 'Ilaiyaraaja Classics', color: '#78350f' },
  { name: 'Anirudh Ravichander', color: '#dc2626' },
  { name: 'Harris Jayaraj Melodies', color: '#7e22ce' },
  { name: 'Yuvan Shankar Raja', color: '#0f766e' },
  { name: 'G.V. Prakash & Modern Tamil', color: '#15803d' },
];

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
