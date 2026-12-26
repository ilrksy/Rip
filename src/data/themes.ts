import type { Language, ThemeId } from '../types';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  mode: 'dark' | 'light';
  premium: boolean;
  swatches: [string, string, string];
  descriptionMs: string;
  descriptionEn: string;
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'github-dark',
    name: 'GitHub Dark',
    mode: 'dark',
    premium: false,
    swatches: ['#0d1117', '#161b22', '#3fb950'],
    descriptionMs: 'Klasik pembangun gelap dengan aksen biru langit & hijau komit.',
    descriptionEn: 'Iconic dark developer canvas with sky blue & commit emerald accents.',
  },
  {
    id: 'github-light',
    name: 'GitHub Light',
    mode: 'light',
    premium: false,
    swatches: ['#ffffff', '#f6f8fa', '#0969da'],
    descriptionMs: 'Bersih, terang dan kontras tajam gaya repositori rasmi.',
    descriptionEn: 'Crisp high-contrast light surface modeled after repository pages.',
  },
  {
    id: 'obsidian-noir',
    name: 'Obsidian Noir',
    mode: 'dark',
    premium: false,
    swatches: ['#08090a', '#111317', '#e6edf3'],
    descriptionMs: 'Estetika monokrom gelap tulen dengan kilauan perak halus ala .rip.',
    descriptionEn: 'Pure nocturnal monochrome black with subtle brushed silver accents.',
  },
  {
    id: 'terminal-matrix',
    name: 'Terminal Emerald',
    mode: 'dark',
    premium: true,
    swatches: ['#070d0a', '#0e1812', '#34d399'],
    descriptionMs: 'Suasana konsol fosfor zamrud untuk jurutera sistem & penggodam etika.',
    descriptionEn: 'Phosphor emerald console palette tuned for systems builders.',
  },
  {
    id: 'nord-frost',
    name: 'Nord Frost',
    mode: 'dark',
    premium: true,
    swatches: ['#1d222c', '#252c38', '#88c0d0'],
    descriptionMs: 'Palet artik lembut berwarna biru ais & slate sejuk mata.',
    descriptionEn: 'Calm arctic slate palette accented with glacial frost blue.',
  },
  {
    id: 'amber-forge',
    name: 'Amber Forge',
    mode: 'dark',
    premium: true,
    swatches: ['#110f0d', '#1b1714', '#e5a93b'],
    descriptionMs: 'Arang hangat dengan sentuhan loyang emas & tempaan industri.',
    descriptionEn: 'Warm charcoal studio lit by brushed brass and molten amber.',
  },
  {
    id: 'alabaster-editorial',
    name: 'Alabaster Paper',
    mode: 'light',
    premium: true,
    swatches: ['#faf8f5', '#f1ede6', '#b45309'],
    descriptionMs: 'Kertas hangat editorial Jepun untuk pereka & penulis kreatif.',
    descriptionEn: 'Warm stone editorial paper curated for designers and writers.',
  },
  {
    id: 'sakura-paper',
    name: 'Sakura Mist',
    mode: 'light',
    premium: true,
    swatches: ['#fdf8f9', '#f6edf0', '#be185d'],
    descriptionMs: 'Tema terang lembut berwarna kertas bunga sakura dengan tipografi dakwat.',
    descriptionEn: 'Delicate blossom paper light theme paired with crisp ink type.',
  },
];

export interface SynthTrack {
  id: string;
  title: string;
  artist: string;
  moodMs: string;
  moodEn: string;
  bpm: number;
  premium: boolean;
}

export const SYNTH_TRACKS: SynthTrack[] = [
  {
    id: 'midnight_rain',
    title: 'Midnight Rain Protocol',
    artist: 'rip.audio // 01',
    moodMs: 'Ambien Hujan & Kord Gelap',
    moodEn: 'Rain Ambient & Warm Minor Chords',
    bpm: 72,
    premium: false,
  },
  {
    id: 'kyoto_rhodes',
    title: 'Kyoto Mist Rhodes',
    artist: 'rip.audio // 02',
    moodMs: 'Piano Elektrik Lo-Fi Tenang',
    moodEn: 'Calm Lo-Fi Electric Piano',
    bpm: 80,
    premium: false,
  },
  {
    id: 'obsidian_drone',
    title: 'Obsidian Horizon',
    artist: 'rip.audio // 03',
    moodMs: 'Pad Sinematik Gelap Minimalis',
    moodEn: 'Minimal Cinematic Sub-Pad',
    bpm: 64,
    premium: true,
  },
  {
    id: 'terminal_pulse',
    title: '0x0F Terminal Lo-Fi',
    artist: 'rip.audio // 04',
    moodMs: 'Arpeggio Sintetik Lembut',
    moodEn: 'Soft Modular Synth Arpeggio',
    bpm: 92,
    premium: true,
  },
];

export interface BadgeMeta {
  id: string;
  labelMs: string;
  labelEn: string;
  color: string;
  icon: string;
}

export const BADGE_CATALOG: Record<string, BadgeMeta> = {
  owner:{id:'owner',labelMs:'Pemilik',labelEn:'Owner',color:'#fed477',icon:'crown'},
  staff:{id:'staff',labelMs:'Staf',labelEn:'Staff',color:'#a5b4fc',icon:'shield'},
  ranking:{id:'ranking',labelMs:'Kedudukan',labelEn:'Ranking',color:'#ffdd99',icon:'award'},
  booster:{id:'booster',labelMs:'Booster',labelEn:'Booster',color:'#ff89bd',icon:'heart'},
  og_founder: { id: 'og_founder', labelMs: 'OG Pengasas', labelEn: 'OG Founder', color: '#f59e0b', icon: 'crown' },
  pro_verified: { id: 'pro_verified', labelMs: 'Pro Disahkan', labelEn: 'Pro Verified', color: '#58a6ff', icon: 'verified' },
  developer: { id: 'developer', labelMs: 'Pembangun', labelEn: 'Developer', color: '#3fb950', icon: 'code' },
  plus_member: { id: 'plus_member', labelMs: 'Ahli Plus', labelEn: 'Plus Member', color: '#38bdf8', icon: 'sparkles' },
  sponsor: { id: 'sponsor', labelMs: 'Penaja', labelEn: 'Sponsor', color: '#f43f5e', icon: 'heart' },
  early_supporter: { id: 'early_supporter', labelMs: 'Penyokong Awal', labelEn: 'Early Supporter', color: '#94a3b8', icon: 'shield' },
  bug_hunter: { id: 'bug_hunter', labelMs: 'Pemburu Pepijat', labelEn: 'Bug Hunter', color: '#2dd4bf', icon: 'bug' },
  contributor: { id: 'contributor', labelMs: 'Penyumbang', labelEn: 'Contributor', color: '#fbbf24', icon: 'git' },
};

export const BANNER_PRESETS = [
  { id: 'obsidian', label: 'Obsidian Coast', url: '/assets/banner-obsidian.jpg' },
  { id: 'kyoto', label: 'Kyoto Emerald Mist', url: '/assets/banner-kyoto.jpg' },
  { id: 'none', label: 'Clean Surface (No Image)', url: '' },
];

export const AVATAR_PRESETS = [
  { id: 'rez', label: 'Nocturnal Dev', url: '/assets/avatar-rez.jpg' },
  { id: 'ilrksy', label: 'Prism Engineer', url: '/assets/avatar-ilrksy.jpg' },
  { id: 'nova', label: 'Editorial Minimal', url: '/assets/avatar-nova.jpg' },
];

export const RARITY_LABELS: Record<string, { ms: string; en: string; color: string }> = {
  common: { ms: 'Asas', en: 'Common', color: '#8b949e' },
  rare: { ms: 'Jarang', en: 'Rare', color: '#58a6ff' },
  epic: { ms: 'Epik', en: 'Epic', color: '#2dd4bf' },
  legendary: { ms: 'Lagenda', en: 'Legendary', color: '#f43f5e' },
  mythic: { ms: 'Mitos', en: 'Mythic', color: '#f59e0b' },
};

export const COPY = {
  ms: {
    navExplore: 'Teroka',
    navStudio: 'Studio Profil',
    navShop: 'Kedai Bingkai',
    navPlans: 'Langganan',
    navShowcase: 'Lihat /rez',
    signIn: 'Log Masuk Google',
    signOut: 'Log Keluar',
    heroTitle: 'Identiti profil bio gaya GitHub dengan kebebasan penuh di rip.ilrksy.com',
    heroSub:
      'Gabungan estetika profil gelap .rip bersama graf sumbangan, repositori dipin, 8 tema boleh tukar, 12 bingkai avatar premium beranimasi dan pemain audio ambien — semuanya dalam satu pautan.',
    claimPlaceholder: 'nama-anda',
    claimCta: 'Tuntut URL',
    openRezCta: 'Cuba Profil /rez',
    liveDemoHint: 'Uji tema & bingkai avatar secara langsung di sebelah kanan',
    featuredHeading: 'Direktori Profil Komuniti',
    featuredSub: 'Klik mana-mana kad untuk membuka halaman penuh rip.ilrksy.com/<nama> bersama efek & audio.',
    searchPlaceholder: 'Cari handle, nama, kemahiran...',
    allThemes: 'Semua Tema',
    views: 'paparan',
    kudos: 'bintang',
    openProfile: 'Buka Profil',
    studioTitle: 'Studio Kustomisasi Profil',
    saveProfile: 'Simpan & Terbitkan',
    saving: 'Menyimpan...',
    savedOk: 'Profil disimpan & diterbitkan!',
    shopTitle: 'Butik Bingkai Avatar Premium',
    shopSub: 'Cuba setiap bingkai beranimasi terus pada avatar anda sebelum membeli dengan RipCoins atau pelan langganan.',
    plansTitle: 'Pelan Langganan & Manfaat',
    plansSub: 'Naik taraf fleksibel untuk tema penuh, Custom CSS, diskaun bingkai avatar dan akses OG seumur hidup.',
    domainGuideTitle: 'Sambungan Domain rip.ilrksy.com',
    copyUrl: 'Salin URL',
    copied: 'Disalin!',
  },
  en: {
    navExplore: 'Explore',
    navStudio: 'Profile Studio',
    navShop: 'Border Boutique',
    navPlans: 'Subscriptions',
    navShowcase: 'View /rez',
    signIn: 'Sign in with Google',
    signOut: 'Sign Out',
    heroTitle: 'GitHub-grade bio identity with full visual freedom on rip.ilrksy.com',
    heroSub:
      'Blending nocturnal .rip profile craft with contribution heatmaps, pinned repositories, 8 switchable themes, 12 animated premium avatar borders, and an ambient synth player — all in one link.',
    claimPlaceholder: 'your-handle',
    claimCta: 'Claim URL',
    openRezCta: 'Inspect /rez Live',
    liveDemoHint: 'Switch themes and avatar borders live on the preview card',
    featuredHeading: 'Community Showcase Directory',
    featuredSub: 'Open any card to launch its full rip.ilrksy.com/<handle> page with effects & ambient sound.',
    searchPlaceholder: 'Search handle, display name, skills...',
    allThemes: 'All Themes',
    views: 'views',
    kudos: 'stars',
    openProfile: 'Open Profile',
    studioTitle: 'Live Profile Studio',
    saveProfile: 'Save & Publish',
    saving: 'Saving...',
    savedOk: 'Profile saved & published!',
    shopTitle: 'Premium Avatar Border Boutique',
    shopSub: 'Preview every animated bezel live on your portrait before unlocking with RipCoins or membership perks.',
    plansTitle: 'Flexible Membership Plans',
    plansSub: 'Upgrade cleanly for all themes, Custom CSS, boutique discounts, and lifetime OG founder privileges.',
    domainGuideTitle: 'rip.ilrksy.com Custom Domain Guide',
    copyUrl: 'Copy URL',
    copied: 'Copied!',
  },
} as const;

export function t(lang: Language, key: keyof (typeof COPY)['ms']): string {
  return COPY[lang][key];
}
