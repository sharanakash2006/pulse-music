import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';

const PALETTES: Array<{ gradient: [string, string]; accent: string }> = [
  { gradient: ['#14532d', '#16a34a'], accent: '#4ade80' },
  { gradient: ['#1e1b4b', '#4338ca'], accent: '#818cf8' },
  { gradient: ['#7f1d1d', '#dc2626'], accent: '#f87171' },
  { gradient: ['#831843', '#db2777'], accent: '#f472b6' },
  { gradient: ['#78350f', '#d97706'], accent: '#fbbf24' },
  { gradient: ['#0c4a6e', '#0284c7'], accent: '#38bdf8' },
];

export interface RemoteTrackEntry {
  id: string;
  provider: 'archive' | 'audius';
  /** For archive: "<identifier>/<fileName>"; for audius: trackId */
  remoteRef: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  folderGroup: string;
  coverGradient: [string, string];
  coverAccent: string;
  artworkUrl?: string;
  addedAt: number;
}

interface ArchiveCollectionSeed {
  id: string;
  defaultPlaylist: string;
  album: string;
  defaultArtist: string;
}

const ARCHIVE_COLLECTIONS: ArchiveCollectionSeed[] = [
  {
    id: 'melody-songs-1990-to-2000-tamil',
    defaultPlaylist: '90s Tamil Hits',
    album: '90s Tamil Melodies',
    defaultArtist: '90s Tamil Hits',
  },
  {
    id: 'PooPookumOssai_201701',
    defaultPlaylist: '90s Tamil Hits',
    album: 'Tamil Best Melodies',
    defaultArtist: '90s Tamil Classics',
  },
  {
    id: 'TamilSadSongs30',
    defaultPlaylist: '90s Tamil Hits',
    album: 'Tamil Classic Melodies',
    defaultArtist: '90s Tamil Classics',
  },
  {
    id: 'IlayarajaMelodies',
    defaultPlaylist: 'Ilaiyaraaja Classics',
    album: 'Ilaiyaraaja Melodies',
    defaultArtist: 'Ilaiyaraaja',
  },
  {
    id: 'Tamil80sSongs_201608',
    defaultPlaylist: 'Ilaiyaraaja Classics',
    album: 'Tamil 80s Evergreen Hits',
    defaultArtist: 'Ilaiyaraaja & S.P.B.',
  },
  {
    id: 'a.-r.-rahman-90s-hits-1992-to-1993-hit-songs-audio-jukebox-tamil-hd',
    defaultPlaylist: 'A.R. Rahman Hits',
    album: 'A.R. Rahman 90s Tamil',
    defaultArtist: 'A.R. Rahman',
  },
  {
    id: 'a-r-tamil-hits',
    defaultPlaylist: 'A.R. Rahman Hits',
    album: 'A.R. Rahman Tamil Collection',
    defaultArtist: 'A.R. Rahman',
  },
  {
    id: '04Paartha',
    defaultPlaylist: 'Harris Jayaraj Melodies',
    album: 'Harris Jayaraj Tamil Hits',
    defaultArtist: 'Harris Jayaraj',
  },
  {
    id: 'TamilMusixIruMugan2016ItunesUntouchedSountracksHarrisJayarajMusical',
    defaultPlaylist: 'Harris Jayaraj Melodies',
    album: 'Iru Mugan (Tamil)',
    defaultArtist: 'Harris Jayaraj',
  },
  {
    id: 'TamilMusixDharmadurai2016ItunesUntouchedSoundtracksYuvanShankarRajaMusical',
    defaultPlaylist: 'Yuvan Shankar Raja',
    album: 'Dharmadurai (Tamil)',
    defaultArtist: 'Yuvan Shankar Raja',
  },
  {
    id: 'tamil-melody-hits',
    defaultPlaylist: '2K Tamil Hits',
    album: '2K Tamil Melody Hits',
    defaultArtist: '2K Tamil Hits',
  },
  {
    id: 'AskkuLaska',
    defaultPlaylist: '2K Tamil Hits',
    album: '2K Tamil Super Hits',
    defaultArtist: '2K Tamil Hits',
  },
  {
    id: 'Mid-hits',
    defaultPlaylist: '2K Tamil Hits',
    album: 'Mid-2K Tamil Hits',
    defaultArtist: '2K Tamil',
  },
  {
    id: 'EnnavaleAdiEnnavale_201804',
    defaultPlaylist: '2K Tamil Hits',
    album: '2K & 90s Tamil Favorites',
    defaultArtist: 'Tamil Melodies',
  },
  {
    id: 'VinmeenVithaiyilStarMusiQ.Com',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Modern Tamil Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'singapennemasstamilan.in',
    defaultPlaylist: 'A.R. Rahman Hits',
    album: 'Bigil (Tamil)',
    defaultArtist: 'A.R. Rahman',
  },
  {
    id: 'unakagamasstamilan.in',
    defaultPlaylist: 'A.R. Rahman Hits',
    album: 'Bigil (Tamil)',
    defaultArtist: 'A.R. Rahman',
  },
  {
    id: 'anirudh_20230524',
    defaultPlaylist: 'Anirudh Ravichander',
    album: 'Anirudh Hits Collection',
    defaultArtist: 'Anirudh Ravichander',
  },
  {
    id: 'VikramVikram',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Vikram (2022)',
    defaultArtist: 'Anirudh Ravichander',
  },
  {
    id: 'katchi-sera',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Katchi Sera (2024)',
    defaultArtist: 'Sai Abhyankkar',
  },
  {
    id: 'thalapathi-vijay-ranjithame-varisu-tamil',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Varisu (2023)',
    defaultArtist: 'Thaman S & Vijay',
  },
  {
    id: 'thee-thalapthi-vijay-thalapathi-tamil-song-new',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Varisu (2023)',
    defaultArtist: 'Thaman S & STR',
  },
  {
    id: 'arariraro-varisu-ks-chitra-thalapathi-vijay-tamil',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Varisu (2023)',
    defaultArtist: 'Thaman S & K.S. Chithra',
  },
  {
    id: 'vaa-thalaivaa-song-thalapathi-vijay-rashmika-varisu',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Varisu (2023)',
    defaultArtist: 'Thaman S',
  },
  {
    id: 'fear-song-from-devara-part-1-tamil-anirudh-ravichander-vishnu-edavan',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Devara Tamil (2024)',
    defaultArtist: 'Anirudh Ravichander',
  },
  {
    id: 'daavudi-audio-song-devara-ntr-janhvi-kapoor-koratala-siva-anirudh',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Devara Tamil (2024)',
    defaultArtist: 'Anirudh Ravichander',
  },
  {
    id: 'RemoSirikkadheyMusicVideoAnirudhRavichanderSivakarthikeyanKeerthiSuresh.mp3',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Modern Tamil Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'anthaathi-mass-tamilan.com',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Latest Tamil Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'ther-thiruvizha-mass-tamilan.dev',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Trending Tamil Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'kutti-story-mass-tamilan.io_202206',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Tamil Love & Indie Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'viral-tamil-songs',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Viral Tamil Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'feel-good-tamil-song',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Feel Good Tamil',
    defaultArtist: 'Tamil Melodies',
  },
  {
    id: 'baby-baby_202305',
    defaultPlaylist: 'G.V. Prakash & Modern Tamil',
    album: 'Latest Tamil Collection',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'tamil_song_playlist_202401',
    defaultPlaylist: '2K Tamil Hits',
    album: 'Tamil Movie Hits',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'tamil-mix',
    defaultPlaylist: '2K Tamil Hits',
    album: 'Tamil Hits Mix',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: 'en-uyire',
    defaultPlaylist: '2K Tamil Hits',
    album: 'Tamil Evergreen Hits',
    defaultArtist: 'Tamil Melodies',
  },
  {
    id: 'Yuvan-songs',
    defaultPlaylist: 'Yuvan Shankar Raja',
    album: 'Yuvan Shankar Raja Hits',
    defaultArtist: 'Yuvan Shankar Raja',
  },
  {
    id: 'meherezylaa-yuvan-shankar-raja-tamil',
    defaultPlaylist: 'Trending Tamil (2022–2026)',
    album: 'Maanaadu / Yuvan Hits',
    defaultArtist: 'Yuvan Shankar Raja',
  },
  {
    id: 'arr_hits_202507',
    defaultPlaylist: 'A.R. Rahman Hits',
    album: 'A.R. Rahman Classics & New',
    defaultArtist: 'A.R. Rahman',
  },
  {
    id: 'mun-andhi',
    defaultPlaylist: 'Harris Jayaraj Melodies',
    album: 'Harris Jayaraj Hits',
    defaultArtist: 'Harris Jayaraj',
  },
  {
    id: 'harrishjayaraj',
    defaultPlaylist: 'Harris Jayaraj Melodies',
    album: 'Harris Jayaraj Collection',
    defaultArtist: 'Harris Jayaraj',
  },
  {
    id: 'Tamil_songs_2024_hello',
    defaultPlaylist: '2K Tamil Hits',
    album: 'Tamil Movie Favorites',
    defaultArtist: 'Tamil Hits',
  },
  {
    id: '3500-TAMIL-PART-2',
    defaultPlaylist: '2K Tamil Hits',
    album: 'Tamil Hits Collection',
    defaultArtist: 'Tamil Hits',
  },
];

const AUDIUS_QUERIES = [
  'tamil song',
  'tamil melody',
  'kollywood',
  'anirudh tamil',
  'yuvan shankar raja',
  'ar rahman tamil',
  'ilayaraja',
  'harris jayaraj',
  'hiphop tamizha',
  '90s tamil',
  '2k tamil',
  'gv prakash tamil',
  'santhosh narayanan',
  // 2022-2026 trending Tamil queries
  'arabic kuthu',
  'megham karukatha',
  'thenmozhi',
  'thaai kelavi',
  'life of pazham',
  'hukum jailer',
  'kaavaalaa',
  'vaa vaathi',
  'ranjithame',
  'thee thalapathy',
  'katchi sera',
  'aasa kooda',
  'sai abhyankkar',
  'ennai vittu',
];

const TAMIL_STRICT_RE =
  /tamil|tamizh|kollywood|ilayaraja|ilaiyaraaja|anirudh|yuvan shankar|harris jayaraj|hiphop tamizha|gv prakash|santhosh narayanan|sai abhyankkar|ar rahman|a\.?r\.?\s*rahman|spb|dhanush|vijay|ajith|rajini|kamal|kaavaalaa|katchi sera|aasa kooda|ranjithame|vaathi|rowdy baby|vaseegara|munbe|nenjukkul|ennavale|arabic kuthu|halamithi|megham karukatha|thenmozhi|thaai kelavi|life of pazham|hukum|thalaivar alappara|thee thalapathy|ennai vittu|jimikki ponnu|pathala pathala|porkanda singam|jalabulajangu|dippam dappam|தமிழ்/i;

const NON_TAMIL_OR_NOISE_RE =
  /\b(quran|bible|sermon|homily|bayan|speech|podcast|lecture|trailer|ringtone|jukebox|mashup|medley|nonstop|malayalam|telugu|hindi|punjabi|kannada|bhojpuri|zelda|nintendo|type beat|arpit bala|savi kahlon|deltamix|kolaru pathigam|sivaya namaha|vettam|eelam|prabhakaran|maaveerar|bgm|instrumental|bass boosted|slowed|reverb|soulcracker|kalimba|boogie|unkle adams|jody breeze|darkstarz|samajavaragamana|inkem inkem|vachindamma|hrudayame|neeli neeli|dekho dekho|jehda nasha|besharam|chura|chiptune|body building|dil bechara|tamasha|rockstar|raanjhanaa|kun faya|agar tum saath|nadaan parindey|downloadming|gandi baat|saree ke fall|tune maari)\b/i;

function hashNum(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function cleanLabel(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/www\.[a-z0-9.-]+/gi, ' ')
    .replace(/y2mate\.com\s*-\s*/gi, ' ')
    .replace(/::\s*/g, ' ')
    .replace(
      /[a-z0-9.-]+\.(com|net|org|in|cc|info|ml|tk|me|fm|club|co|so|dev|io|one)\b/gi,
      ' ',
    )
    .replace(/\s*\.(one|dev|so|io|fm|cc)\b/gi, ' ')
    .replace(/\.(mp3|m4a|ogg|wav|flac)$/i, '')
    .replace(/\[(?!\s*\])[^\]]*\]/g, ' ')
    .replace(/\[\s*\]|\(\s*\)/g, ' ')
    .replace(/\((MP3\s*320K|320\s*kbps|128\s*kbps|128k|256k|RoyalJatt|PagalWorld|Songspk\d*|Single|Audio|Official)\)/gi, ' ')
    .replace(/\b(old)?tamilmp3|starmusiq|masstamilan|isaimini|isaiwave|vmusiq|tamilhits|tamiltunes|tamildada|tamilwire|tamilanda|newtamilhits|freetamilmp3|tnwap|tnmp3|admmusics|songspk44|sensongs|pagalworld\b/gi, ' ')
    .replace(/^\d{1,3}[\s._-]+/, '')
    .replace(/_/g, ' ')
    .replace(/["'`]+/g, '')
    .replace(/\s*[-–—|]+\s*\d*$/g, '')
    .replace(/^[-–—|]+\s*/g, '')
    .replace(/\s*[-–—]{2,}\s*/g, ' - ')
    .replace(/([A-Za-z])-([A-Za-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalSongKey(title: string): string {
  let s = title
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(male|female|duet|reprise|unplugged|remix|version|full song|video song|lyric video|lyric song|official lyric video|official video song|official|audio|tamil|song|from\s+.*|v\d+)\b/gi, ' ')
    .replace(/\b(a\.?\s*r\.?\s*rahman|anirudh.*|ilayaraja|ilaiyaraaja|yuvan.*|harris.*|gv prakash.*|santhosh.*|thaman.*|sai abhyankkar.*|sai smriti|shakthisree gopalan|ilango krishnan|madhushree|samyuktha|ken royson|think indie|pradeep ranganathan|ags|thalapathy|vijay|dhanush|rajini|kamal|rashmika|nelson|vamshi paidipally|sun pictures|str|halamithi habibo|varisu|beast|thiruchitrambalam|jailer|vaathi|devara|love today|vikram title track|pagalworld|fanworldsong)\b/gi, ' ');

  // Keep leading title before extra dash/pipe movie descriptions if first half is long enough
  const dashIdx = s.search(/\s[-–|]\s/);
  if (dashIdx >= 6) {
    s = s.slice(0, dashIdx);
  }

  return s
    .replace(/[^a-z\u0b80-\u0bff]+/g, '')
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ae/g, 'e')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/bh/g, 'b')
    .replace(/gh/g, 'g')
    .replace(/kh/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/zh/g, 'l')
    .replace(/(.)\1+/g, '$1')
    .trim();
}

function routeComposerOrEraPlaylist(
  title: string,
  artist: string,
  album: string,
  fallbackPlaylist: string,
): string {
  const blob = `${title} ${artist} ${album}`
    .toLowerCase()
    .replace(/\bvikram prabhu\b/g, ' ')
    .replace(/\bsaamy\b.*\bvikram\b/g, ' ');

  // 0. 2022-2026 Tamil Trending Hits
  if (
    /\b(arabic kuthu|halamithi|beast mode|jolly o gymkhana|\bbae\b|dippam dappam|jalabulajangu|pathala pathala|porkanda singam|once upon a time|wasted|\bvikram\b|megham karukatha|thenmozhi|thaai kelavi|life of pazham|private party|ranjithame|thee thalapathy|soul of varisu|celebration of varisu|vaa thalaivaa|jimikki ponnu|kaavaalaa|hukum|hukam|thalaivar alappara|vaa vaathi|ennai vittu|katchi sera|aasa kooda|sai abhyankkar|fear song|daavudi|devara|varisu|jailer|thiruchitrambalam|love today|pacha elai|mark antony|adhirudha|jigarthanda doublex|10000 pax|ponniyin selvan|aga naga|ponni nadhi|chola chola|ratchasa maamaney|alaikadal|cobra|adheeraa|meherezylaa|anju vanna poove|maamannan|raasa kannu|nenjame nenjame|vendhu thanindhathu|kaalathukkum nee venum|marakkuma nenjam|mallipoo|kaathu vaakula|two two two|naan pizhai|rendu kaadhal|rathamaarey|captain miller|rise of miller|ayalaan|raayan|amaran|hey minnale|vettaiyan|manasilaayo|goat|whistle podu|matta|viduthalai|kaattumalli|vidaamuyarchi|sawadeeka|pathikichu|ayyo pathikichu|retro|kanimaa|coolie|good bad ugly|golden sparrow|dragon|2022|2023|2024|2025|2026)\b/.test(
      blob,
    ) ||
    /\badiyae\b/.test(album.toLowerCase())
  ) {
    return 'Trending Tamil (2022–2026)';
  }

  // 1. Anirudh Ravichander (pre-2022 classics)
  if (
    /anirudh|kolaveri|kaavaalaa|vaathi|hukum|arabic kuthu|sirikkadhey|senjitaley|mersalaayitten|hey mama|ey inga paaru|osaka osaka|po indru neeyaga|donu donu|thangamey|kanave kanave|kannazhaga|velicha poove|ennai maatrum kadhale|oh penne|neeyum naanum|aaluma doluma|marana mass|chilla chilla|naa ready/.test(
      blob,
    )
  ) {
    return 'Anirudh Ravichander';
  }

  // 2. A.R. Rahman
  if (
    /rahman|\ba\.?r\.?r\b|ennodu nee irundhal|aila aila|ladio|mental manadhil|parandhu sella|pookkale satru|munbe vaa|munbae vaa|roja|kadhal rojave|pudhu vellai mazhai|uyire|nenjinile|ennake ennaka|ennavale|uyirum neeye|alaipayuthey|pachai nirame|snehithane|kanmani anbodu|vaseegara.*rahman|new york nagaram|marudhani|hosanna|mannipaaya|aaromale|nenjukkulle|moongil thottam|adada mazhaida.*rahman|usure pogudhey|kaathalae|chiku buk|mustafa|ottagathai|anjali anjali|kurukku siruthavale|konjam nilavu|minnal|evano oruvan|malargale|kannalanae|thillana|telephone manipul|soniya|poovukkul|anbendra/.test(
      blob,
    )
  ) {
    return 'A.R. Rahman Hits';
  }

  // 3. Yuvan Shankar Raja
  if (
    /yuvan|\bu1\b|pogadhe|deepavali|dharmadurai|endha pakkam|aandipatti|poi vaada|makka kalanguthappa|naan kaatrilae|high on love|yedhedo ennangal|ippadiye|kadhal vaithu|anbae peranbae|anbe peranbe|rowdy baby|loosu penne|kan pesum|ninaithu ninaithu|thuli thuli|ennai konjam|en kadhal solla|oruvan oruvan.*yuvan|adiyae kolluthey.*yuvan|idhu varai|o mahazeeya|venmegam|paravaiye engu|kanmoodi thirakkumbothu|pogathey/.test(
      blob,
    )
  ) {
    return 'Yuvan Shankar Raja';
  }

  // 4. Harris Jayaraj
  if (
    /harris jayaraj|vaseegara|venmathiye|unakkul naan|dhimu dhimu|oru maalai|manjalveyil|kadhal yaanai|mudhal kanavae|oru ponnagai|neruppae|moongil kaadugalay|paartha mudhal|enai marubadi|enai saaithaalae|engeyum kaadhal|ennamo yeadho|annul maelae|anbe en anbe|nenjukkul peidhidum|mundhinam|adiyae kolluthey|hasili fisili|irumugan|halena|helena|kannai vittu|suttum vizhi|oru manam|thozhiya en kadhaliya/.test(
      blob,
    )
  ) {
    return 'Harris Jayaraj Melodies';
  }

  // 5. Ilaiyaraaja
  if (
    /ilayaraja|ilaiyaraaja|isaignani|thendral vandhu|raja raja chozhan|mandram vandha|nilave vaa|kaatril enthan|ilaya nila|poongatru|poove sempoove|kanmani anbodu|sundari kannal|agaya gangai|aagaya thamarai|aalapol ejamaan|aathankara|naan thedum sevvanthi|aasai adhigam|chinna thayaval|en iniya pon nilave|senthoora poove|valai osai|oh butterfly|pudhu mapillaikku/.test(
      blob,
    )
  ) {
    return 'Ilaiyaraaja Classics';
  }

  // 6. G.V. Prakash / Santhosh Narayanan / D. Imman / Hiphop Tamizha / Modern Tamil
  if (
    /g\.?v\.?\s*prakash|santhosh narayanan|d\.?\s*imman|imman|hiphop tamizha|thaman|vijay antony|sid sriram|katchi sera|ranjithame|ei suzhali|ariraro|en jeevan|chella kutti|azhagu kutty|party with the pei|kalasala|idicha pacharisi|unakkaga|pookkal pookkum|yaathe yaathe|pirai thedum|un mela aasadhaan|aayirathil oruvan|enkeyoo paartha|kadavule|kanave|un vizhigalil|kurumba|thalli pogathey|adiye|mogathirai|mayakkam enna|naan nee|neruppu da|rakita|vaadi pulla|takkaru|meesaya murukku/.test(
      blob,
    )
  ) {
    return 'G.V. Prakash & Modern Tamil';
  }

  return fallbackPlaylist;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 12000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchFreeTamilCatalog(): Promise<RemoteTrackEntry[]> {
  const collected: RemoteTrackEntry[] = [];
  const seenKeys = new Set<string>();
  const now = Date.now();

  const pushEntry = (entry: RemoteTrackEntry) => {
    if (!entry.title || entry.title.length < 3) return;
    if (NON_TAMIL_OR_NOISE_RE.test(`${entry.title} ${entry.artist}`)) return;
    const key = canonicalSongKey(entry.title);
    if (!key || key.length < 3 || seenKeys.has(key)) return;
    seenKeys.add(key);
    collected.push(entry);
  };

  // 1. Fetch curated Archive.org Tamil collections
  for (let i = 0; i < ARCHIVE_COLLECTIONS.length; i += 4) {
    const batch = ARCHIVE_COLLECTIONS.slice(i, i + 4);
    const metaResults = await Promise.all(
      batch.map(async (col) => ({
        col,
        data: await fetchJsonWithTimeout<{
          files?: Array<{
            name: string;
            source?: string;
            title?: string;
            artist?: string;
            creator?: string;
            album?: string;
            length?: string;
          }>;
        }>(`https://archive.org/metadata/${encodeURIComponent(col.id)}`),
      })),
    );

    for (const { col, data } of metaResults) {
      if (!data?.files?.length) continue;
      const thumbFile = data.files.find(
        (f) => /\.(jpg|jpeg|png)$/i.test(f.name) && !f.name.includes('spectrogram'),
      );
      const collectionArtwork = thumbFile
        ? `https://archive.org/download/${encodeURIComponent(col.id)}/${thumbFile.name
            .split('/')
            .map(encodeURIComponent)
            .join('/')}`
        : `https://archive.org/services/img/${encodeURIComponent(col.id)}`;

      for (const file of data.files) {
        if (file.source !== 'original') continue;
        if (!/\.(mp3|m4a|ogg|flac)$/i.test(file.name)) continue;

        const dur = Math.round(Number.parseFloat(file.length || '0') || 0);
        if (dur > 0 && (dur < 75 || dur > 600)) continue;

        const rawTitle = file.title || file.name.split('/').pop() || file.name;
        let title = cleanLabel(rawTitle);
        if (!title || title.length < 3) continue;

        let cleanedArtist = cleanLabel(file.artist || file.creator || '');
        const artistTitleMatch = /^(a\.?\s*r\.?\s*rahman[^-]*|sai abhyankkar[^-]*|anirudh[^-]*|yuvan[^-]*|harris[^-]*|d\.?\s*imman[^-]*|santhosh narayanan[^-]*|g\.?\s*v\.?\s*prakash[^-]*)\s*-\s*(.+)$/i.exec(
          title,
        );
        if (artistTitleMatch) {
          if (!cleanedArtist || cleanedArtist.length < 2) {
            cleanedArtist = artistTitleMatch[1].trim();
          }
          title = artistTitleMatch[2].trim();
        }
        const artist =
          cleanedArtist &&
          cleanedArtist.length >= 2 &&
          cleanedArtist.toLowerCase() !== title.toLowerCase()
            ? cleanedArtist
            : col.defaultArtist;

        const cleanedAlbum = cleanLabel(file.album || '') || col.album;
        const playlist = routeComposerOrEraPlaylist(
          title,
          artist,
          cleanedAlbum,
          col.defaultPlaylist,
        );

        const palette = PALETTES[hashNum(title) % PALETTES.length];
        const remoteRef = `${col.id}/${file.name}`;
        const id = `arch-${hashNum(remoteRef).toString(36)}`;

        pushEntry({
          id,
          provider: 'archive',
          remoteRef,
          title,
          artist,
          album: cleanedAlbum,
          duration: dur || 240,
          folderGroup: playlist,
          coverGradient: palette.gradient,
          coverAccent: palette.accent,
          artworkUrl: collectionArtwork,
          addedAt: now - collected.length * 10,
        });
      }
    }
  }

  // 2. Fetch Audius free-to-stream Tamil songs (strictly Tamil music only)
  for (let i = 0; i < AUDIUS_QUERIES.length; i += 4) {
    const batch = AUDIUS_QUERIES.slice(i, i + 4);
    const searchResults = await Promise.all(
      batch.map((q) =>
        fetchJsonWithTimeout<{
          data?: Array<{
            id: string;
            title?: string;
            duration?: number;
            is_streamable?: boolean;
            tags?: string;
            description?: string;
            genre?: string;
            user?: { name?: string };
            artwork?: { '480x480'?: string; '150x150'?: string };
          }>;
        }>(
          `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=50&app_name=PulseMusic`,
        ),
      ),
    );

    for (const res of searchResults) {
      for (const tr of res?.data || []) {
        if (!tr.id || tr.is_streamable === false) continue;
        const dur = Math.round(tr.duration || 0);
        if (dur < 90 || dur > 480) continue;

        const contentBlob = [tr.title, tr.tags, tr.description].filter(Boolean).join(' ');
        if (!TAMIL_STRICT_RE.test(contentBlob)) continue;
        if (NON_TAMIL_OR_NOISE_RE.test(`${contentBlob} ${tr.user?.name || ''}`)) continue;

        const title = cleanLabel(tr.title || '');
        if (!title || title.length < 3) continue;

        const artist = cleanLabel(tr.user?.name || '') || 'Tamil Indie';
        const fallback =
          /90s/i.test(contentBlob)
            ? '90s Tamil Hits'
            : /2k/i.test(contentBlob)
              ? '2K Tamil Hits'
              : 'G.V. Prakash & Modern Tamil';
        const playlist = routeComposerOrEraPlaylist(title, artist, tr.genre || '', fallback);

        const palette = PALETTES[hashNum(title) % PALETTES.length];

        pushEntry({
          id: `aud-${tr.id}`,
          provider: 'audius',
          remoteRef: tr.id,
          title,
          artist,
          album: playlist,
          duration: dur,
          folderGroup: playlist,
          coverGradient: palette.gradient,
          coverAccent: palette.accent,
          artworkUrl: tr.artwork?.['480x480'] || tr.artwork?.['150x150'],
          addedAt: now - collected.length * 10,
        });
      }
    }
  }

  return collected;
}

export async function proxyRemoteAudioStream(
  entry: RemoteTrackEntry,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const upstreamHeaders: Record<string, string> = {};
  if (typeof req.headers.range === 'string' && req.headers.range) {
    upstreamHeaders.Range = req.headers.range;
  }

  const candidateUrls: string[] = [];
  if (entry.provider === 'audius') {
    const encoded = encodeURIComponent(entry.remoteRef);
    candidateUrls.push(
      `https://discoveryprovider.audius.co/v1/tracks/${encoded}/stream?app_name=PulseMusic`,
      `https://api.audius.co/v1/tracks/${encoded}/stream?app_name=PulseMusic`,
    );
  } else {
    const slashIdx = entry.remoteRef.indexOf('/');
    const identifier = entry.remoteRef.slice(0, slashIdx);
    const filePath = entry.remoteRef.slice(slashIdx + 1);
    const encodedFile = filePath.split('/').map(encodeURIComponent).join('/');
    candidateUrls.push(
      `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedFile}`,
    );
  }

  let upstreamRes: Response | null = null;
  for (const url of candidateUrls) {
    try {
      const r = await fetch(url, { headers: upstreamHeaders, redirect: 'follow' });
      if (r.ok || r.status === 206 || r.status === 416) {
        upstreamRes = r;
        break;
      }
    } catch {
      // try next mirror
    }
  }

  if (!upstreamRes || !upstreamRes.body) {
    if (!res.headersSent) {
      res.statusCode = 502;
      res.end('Unable to stream upstream Tamil audio track');
    }
    return;
  }

  res.statusCode = upstreamRes.status;
  const copyHeaders = ['content-type', 'content-range', 'content-length', 'accept-ranges'];
  for (const name of copyHeaders) {
    const val = upstreamRes.headers.get(name);
    if (val) res.setHeader(name, val);
  }
  if (!upstreamRes.headers.get('accept-ranges')) {
    res.setHeader('Accept-Ranges', 'bytes');
  }

  const nodeStream = Readable.fromWeb(upstreamRes.body as Parameters<typeof Readable.fromWeb>[0]);
  const cleanup = () => {
    nodeStream.destroy();
  };
  res.on('close', cleanup);
  nodeStream.on('error', () => {
    if (!res.writableEnded) res.end();
  });
  nodeStream.pipe(res);
}
