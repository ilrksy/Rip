import type { ProfileDoc } from '../types';
export const sectionNames = {
  about: 'About me',
  projects: 'Projects',
  text: 'Custom text',
  gallery: 'Gallery',
  audio: 'Audio player',
  games: 'Games',
  anime: 'Anime',
  movies: 'Movies & series',
  music: 'Music',
  faq: 'FAQ',
  comments: 'Comments',
};
export type Section = keyof typeof sectionNames;
export const presets = {
  mono: ['Mono Glow', 'none', '#ffffff'],
  rose: ['Ros Merah', 'embers', '#ffa0a4'],
  snow: ['Salji Senyap', 'snow', '#effaff'],
  storm: ['Hujan 777', 'rain', '#ffe8ce'],
  pastel: ['Pastel Langit', 'none', '#a6ddff'],
  terminal: ['Terminal Malam', 'matrix', '#6bffb6'],
  stars: ['Milky Way', 'stars', '#ffffff'],
  birds: ['Silver Lake', 'none', '#ffffff'],
} as const;
export type Skin = keyof typeof presets;
export const handles: Record<string, Skin> = {
  rez: 'mono',
  kuro: 'rose',
  kev: 'birds',
  '777': 'storm',
  fe4r: 'stars',
};
export const defaults = {
  enabled: false,
  skin: 'mono',
  sections: 'about,audio,music,comments',
  layout: 'snap',
  motion: true,
  glow: true,
  accent: '',
  font: '',
  pointer: '',
  decoration: 0,
  avatarArt: '',
  widgetArt: '',
  frameArt: '',
  frameMotion: true,
  edgeAlpha: 60,
  backgroundBlur: 0,
  profileArt: '',
  nameArt: '',
  frameStyle: 'classic',
  iconStyle: 'classic',
  filter: 'none',
  reveal: 'fade',
  intro: 'default',
  mouse: 'default',
  showPlayer: true,
  typeName: false,
  cardMotion: 'default',
  fx: 0,
  badgeMono: true,
  avatarRound: false,
  bio: '',
  text: '',
  faq: '',
  projects: '',
  gallery: '',
  anime: '',
  movies: '',
  games: '',
  favorites: '',
  playlist: '',
  audioList: '',
  anilist: '',
  tmdb: '',
  trakt: '',
  lastfm: '',
  roblox: '',
  riot: '',
  region: 'ap',
  tracker: '',
  rank: '',
  invite: '',
  wallet: '',
  zone: '',
  spotify: true,
  discordAvatar: true,
  activities: true,
  backgrounds: '',
  shuffle: false,
  loop: true,
  interval: 12,
  player: 'lyrics',
  caption: false,
  design: '',
  align: 'center',
  coverRound: false,
  lyrics: '',
  reactive: false,
};
export type Story = typeof defaults;
export const visualOptions = {
  frameStyle: ['classic', 'halo', 'prism', 'trace', 'bare'],
  iconStyle: ['classic', 'bloom', 'float', 'prism', 'none'],
  filter: ['none', 'mono', 'noir', 'frost', 'sepia', 'vivid', 'dream'],
  reveal: ['fade', 'cascade', 'zoom', 'rise'],
  intro: ['default', 'eyes', 'minimal', 'pulse'],
  mouse: ['default', 'comet', 'diamond', 'heart', 'crosshair', 'ring', 'trail', 'none'],
  cardMotion: ['default', 'still', 'tilt', 'hologram'],
};
export function skinStyle(skin: string): Partial<Story> {
  const mono = skin === 'mono',
    space = skin === 'stars';
  return {
    skin,
    accent: '',
    avatarRound: !mono,
    frameStyle: mono ? 'halo' : space ? 'bare' : 'classic',
    iconStyle: mono ? 'bloom' : 'classic',
    filter: 'none',
    intro: mono ? 'eyes' : space ? 'minimal' : 'default',
    typeName: mono,
    reveal: mono ? 'cascade' : space ? 'zoom' : 'fade',
    cardMotion: mono ? 'tilt' : space ? 'still' : 'default',
    mouse: mono ? 'comet' : space ? 'none' : 'default',
    showPlayer: !mono && !space,
  };
}
export const sections = (s: Story) =>
  Array.from(new Set(s.sections.split(',').filter((k): k is Section => Object.hasOwn(sectionNames, k))));
export function decode(raw?: string): Story {
  const out = { ...defaults };
  if (!raw || typeof raw !== 'string' || raw.length > 60000) return out;
  try {
    const data = JSON.parse(raw);
    for (const [key, init] of Object.entries(defaults)) {
      const v = data?.[key];
      if (typeof v === typeof init)
        Object.assign(out, {
          [key]: typeof v === 'string' ? v.slice(0, key === 'lyrics' ? 16000 : 6000) : v,
        });
    }
  } catch {
    return out;
  }
  if (!Object.hasOwn(presets, out.skin)) out.skin = 'mono';
  if (!['snap', 'normal', 'compact'].includes(out.layout)) out.layout = 'normal';
  if (!/^#[a-f\d]{6}$/i.test(out.accent)) out.accent = '';
  for (const [field, options] of Object.entries(visualOptions)) {
    const key = field as keyof typeof visualOptions;
    if (!options.includes(out[key])) out[key] = defaults[key];
  }
  for (const key of ['avatarArt', 'widgetArt', 'frameArt', 'profileArt', 'nameArt'] as const)
    if (!/^[a-f0-9]{12}$/.test(out[key])) out[key] = '';
  out.decoration = Math.min(640, Math.max(0, Math.round(out.decoration)));
  out.edgeAlpha = Math.max(0, Math.min(100, Math.round(out.edgeAlpha)));
  out.backgroundBlur = Math.max(0, Math.min(24, Math.round(out.backgroundBlur)));
  out.fx = Math.min(56, Math.max(0, Math.round(out.fx)));
  return out;
}
export function readStory(p: ProfileDoc, preview = false) {
  if (p.story || preview || p.ownerId !== 'system_showcase' || !Object.hasOwn(handles, p.handle))
    return decode(p.story);
  return demoStory(p.handle);
}
export function demoStory(h: string): Story {
  const skin = handles[h] || 'mono';
  const presetsByName: Record<string, Partial<Story>> = {
    rez: {
      sections: 'anime,audio,music,about,projects,games,movies,comments',
      bio: 'founder of Rip | building quiet things | midnight radio',
      rank: 'Diamond II · 78 RR · Lv. 142',
      widgetArt: '8a4f584a753c',
      tracker: 'https://tracker.gg/valorant',
    },
    kuro: {
      sections: 'audio,gallery,about,comments',
      bio: 'a little red in the dark | midnight garden',
      decoration: 98,
    },
    kev: {
      sections: 'about,projects,anime,comments',
      bio: 'design & development | building tools for the open web',
      zone: 'Asia/Kuala_Lumpur',
    },
    fe4r: {
      sections: 'faq,audio,gallery,music,comments',
      bio: 'im just 2tired',
      faq: 'What do you collect? | Photos of the night sky.\nWho lives here? | Miso, Yuki, Toast and Moon.\nWhat am I listening to? | My own ambient loops.',
    },
    '777': {
      sections: 'music,audio,comments',
      bio: 'somewhere above the clouds | stay for the rain',
      invite: 'https://discord.com/servers',
      decoration: 12,
    },
  };
  return { ...defaults, enabled: true, ...skinStyle(skin), ...presetsByName[h] };
}
export function safeUrl(value?: string) {
  const v = String(value || '').trim();
  if (/^\/assets\/[a-z0-9_./-]+$/i.test(v) && !v.includes('..')) return v;
  try {
    const url = new URL(v);
    if (url.protocol === 'https:' && !url.username && !url.password && !/['"()<>\\\s]/.test(v))
      return url.href;
  } catch {}
  return '';
}
export const lines = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
export type Item = {
  title: string;
  detail?: string;
  image?: string;
  url?: string;
  tile?: number;
  score?: string;
  audio?: string;
};
export const parseItems = (v: string, limit = 80): Item[] =>
  lines(v)
    .slice(0, limit)
    .map((row) => {
      const [title, detail, image, url, score] = row.split('|').map((v) => v.trim());
      return { title, detail, image: safeUrl(image), url: safeUrl(url), score };
    });
export const sampleAnime = [
  'Rainfall',
  'After the Gate',
  'Last Train',
  'Sky Garden',
  'In the Blue',
  'Homeward',
  'First Light',
  'Tidal Moon',
].map((title, i) => ({
  title,
  detail: 2026 - i + ' · ' + (i % 2 ? 'Movie' : 'TV'),
  score: (9.6 - i * 0.2).toFixed(1),
  tile: i % 4,
}));
export const sampleMusic = [
  'Nocturne',
  'Echowood',
  'Rose line',
  'Still blue',
  'Velvet sky',
  'Silver rain',
].map((title, i) => ({ title, detail: 'Rip · Demo', tile: i % 4 }));
export function clock(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00';
  const s = Math.floor(Math.max(0, seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
