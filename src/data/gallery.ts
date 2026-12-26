import { decode, handles, presets, skinStyle, type Story, type Skin } from '../story/model';
import type { ProfileDoc } from '../types';
import profiles from './templates.json';
import { sceneStyle, validDesign } from './compositions';
import { THEMES } from './themes';

const appearanceKeys = [
  'caption',
  'coverRound',
  'frameMotion',
  'edgeAlpha',
  'backgroundBlur',
  'frameStyle',
  'filter',
  'iconStyle',
  'mouse',
  'cardMotion',
  'intro',
  'reveal',
  'avatarArt',
  'widgetArt',
  'frameArt',
  'profileArt',
  'nameArt',
  'accent',
  'typeName',
  'showPlayer',
  'glow',
  'avatarRound',
  'motion',
  'decoration',
  'fx',
  'badgeMono',
  'reactive',
] as const;
type Appearance = Pick<Story, (typeof appearanceKeys)[number]>;
function appearance(s: Story): Appearance {
  return Object.fromEntries(appearanceKeys.map((k) => [k, s[k]])) as Appearance;
}
// Only visual settings may leave a draft. Keep identity, links, CSS and audio private.
export type Look = Pick<
  ProfileDoc,
  | 'themeId'
  | 'layoutMode'
  | 'cardOpacity'
  | 'cardBlur'
  | 'borderRadius'
  | 'fontFamily'
  | 'usernameEffect'
  | 'bgEffect'
  | 'cursorEffect'
  | 'overlayEffect'
  | 'sceneId'
> & { design?: string; skin?: Skin; appearance?: Appearance };
export type Scene = Exclude<Look['sceneId'], undefined | 'none'>;
export type Template = {
  id: string;
  name: string;
  author: string;
  style: Look;
  tier: 'Free' | 'Premium';
  tags?: string;
  uses: number;
  stars: number;
  portrait?: string;
  cover?: string;
};
export const scenes: Scene[] = ['maple', 'sky', 'winter', 'onyx', 'fog', 'cloud', 'night', 'roses'];
const base: Look = {
  themeId: 'obsidian-noir',
  layoutMode: 'centered_glass',
  sceneId: 'maple',
  cardOpacity: 48,
  cardBlur: 5,
  borderRadius: 13,
  fontFamily: 'inter',
  usernameEffect: 'sparkle',
  bgEffect: 'embers',
  cursorEffect: 'sparkles',
  overlayEffect: 'none',
};

const featured: Template[] = [
  { id: 'meee-2', name: 'Meee 2', author: 'makima', tier: 'Free', uses: 6, stars: 0, style: base },
  {
    id: 'light-blue',
    name: 'light blue',
    author: 'nagi_tatsuki',
    tier: 'Free',
    uses: 8,
    stars: 0,
    style: {
      ...base,
      sceneId: 'sky',
      themeId: 'github-light',
      bgEffect: 'none',
      usernameEffect: 'glow_ice',
      cursorEffect: 'trail',
      borderRadius: 8,
      cardOpacity: 40,
      cardBlur: 4,
    },
  },
  {
    id: 'yen',
    name: 'Yen Template',
    author: 'hs4',
    tags: 'soft, jaydes, peaceful',
    tier: 'Free',
    uses: 18,
    stars: 4,
    style: {
      ...base,
      sceneId: 'winter',
      bgEffect: 'snow',
      cursorEffect: 'ring',
      usernameEffect: 'typewriter',
      overlayEffect: 'silver',
      cardBlur: 4,
      borderRadius: 12,
    },
  },
  {
    id: 'asad',
    name: 'asad',
    author: 'larp',
    tier: 'Premium',
    uses: 0,
    stars: 1,
    style: {
      ...base,
      sceneId: 'onyx',
      bgEffect: 'stars',
      usernameEffect: 'shimmer',
      fontFamily: 'space',
      cursorEffect: 'crosshair',
      borderRadius: 5,
      cardBlur: 2,
    },
  },
];

const details: [
  string,
  string,
  string,
  number,
  number,
  boolean,
  Scene,
  Look['bgEffect'],
  Look['overlayEffect'],
  Look['themeId'],
][] = [
  ['Depression', '—', 'fog', 33, 2, false, 'fog', 'none', 'vignette', 'obsidian-noir'],
  ['Flexzz', '—', 'rap', 6, 0, false, 'onyx', 'embers', 'grain', 'amber-forge'],
  ['toji', '—', 'black and white manhwa typa', 46, 3, false, 'winter', 'snow', 'silver', 'obsidian-noir'],
  [
    '$ir Abe',
    'hs4',
    'underground rap rage',
    11,
    2,
    false,
    'onyx',
    'fireflies',
    'aurora',
    'terminal-matrix',
  ],
  ['cutest', 'bipolar', '', 9, 4, true, 'sky', 'snow', 'light_leak', 'sakura-paper'],
  ['nxchoy', 'loud', 'purple', 7, 1, false, 'night', 'stars', 'aurora', 'obsidian-noir'],
  ['Dark', 'stxrboi_rrx', 'Dark', 16, 1, false, 'night', 'stars', 'vignette', 'terminal-matrix'],
  ['Cxrse 2', 'band', 'aesthetic dark', 59, 3, false, 'fog', 'rain', 'silver', 'obsidian-noir'],
  ['cloudy', 'v', 'clouds', 5, 3, true, 'cloud', 'rain', 'silver', 'github-dark'],
  ['larp', 'ztrx00x', 'glass', 16, 1, false, 'roses', 'embers', 'light_leak', 'sakura-paper'],
];
const documented = details.map(
  ([name, author, tags, uses, stars, premium, sceneId, bgEffect, overlayEffect, themeId], i): Template => ({
    id: 'guide-' + i,
    name,
    author,
    tags,
    uses,
    stars,
    tier: premium ? 'Premium' : 'Free',
    style: {
      ...base,
      design: 'guide-' + i,
      sceneId,
      bgEffect,
      overlayEffect,
      themeId,
      cardOpacity: 45 + i * 4,
      cardBlur: i * 2,
      usernameEffect: i % 2 ? 'shimmer' : 'glow_ice',
    },
  })
);
const variations: [Look['bgEffect'], Look['overlayEffect'], Look['usernameEffect'], string[]][] = [
  ['rain', 'grain', 'shimmer', ['Scarlet Rain', 'Sea Glass', 'Still Weather', 'Rain on Velvet']],
  ['fireflies', 'light_leak', 'sparkle', ['Golden Maple', 'Daybreak', 'Lantern Walk', 'Afterglow']],
  ['constellation', 'aurora', 'glow_ice', ['Northbound', 'Airglow', 'Aurora Pass', 'Star Map']],
  ['stars', 'vignette', 'typewriter', ['Night Garden', 'Twilight', 'Quiet Pines', 'Eclipse']],
  ['matrix', 'scanlines', 'glitch', ['Red Signal', 'Cloud Console', 'Snow Crash', 'Midnight Terminal']],
  ['snow', 'none', 'shimmer', ['First Frost', 'Paper Wings', 'Whiteout', 'Silver Ash']],
  ['embers', 'grain', 'glitch', ['Wildfire', 'Peach Sky', 'Last Light', 'Cinder']],
  ['none', 'silver', 'none', ['Ink Lake', 'Still Life', 'December', 'Film Noir']],
  ['rain', 'aurora', 'rainbow', ['Prism', 'High Tide', 'Glacier', 'Opal']],
  ['fireflies', 'vignette', 'typewriter', ['Forest Notes', 'Summer Letter', 'Silent Road', 'Black Iris']],
  ['constellation', 'light_leak', 'sparkle', ['Solstice', 'Sundial', 'Winter Sun']],
];
const remixes = variations.flatMap(([bgEffect, overlayEffect, usernameEffect, names], row) =>
  names.map((name, i): Template => {
    const source = featured[i];
    const premium = [2, 4, 8].includes(row);
    return {
      ...source,
      id: name.toLowerCase().replaceAll(' ', '-'),
      name,
      author: 'rip',
      uses: 0,
      stars: 0,
      tier: premium ? 'Premium' : 'Free',
      style: {
        ...source.style,
        design: 'mix-' + row,
        bgEffect,
        overlayEffect,
        usernameEffect,
        cardOpacity: 42 + row * 4,
        cardBlur: row * 2,
        borderRadius: 5 + row * 2,
        fontFamily: (['space', 'inter', 'serif', 'jetbrains'] as const)[row % 4],
        cursorEffect: (['trail', 'crosshair', 'ring', 'sparkles'] as const)[row % 4],
      },
    };
  })
);
export const catalogue: Template[] = [
  ...featured,
  ...documented,
  ...profiles.map((p): Template => ({
    id: p.id,
    name: p.name,
    author: p.id,
    uses: 0,
    stars: 0,
    portrait: '/assets/avatar-' + p.avatar + '.jpg',
    cover: '/assets/banner-' + p.image + '.jpg',
    tier: THEMES.find((t) => t.id === p.style.themeId)?.premium ? 'Premium' : 'Free',
    style: { ...p.style, sceneId: 'none', skin: handles[p.id] } as Look,
  })),
  ...remixes.slice(0, 33),
];

const choices = {
  sceneId: ['none', ...scenes],
  themeId: THEMES.map((t) => t.id),
  layoutMode: ['github_bento', 'centered_glass', 'terminal_cli', 'editorial_split'],
  fontFamily: ['inter', 'jetbrains', 'space', 'serif'],
  bgEffect: ['none', 'stars', 'snow', 'rain', 'fireflies', 'embers', 'matrix', 'constellation'],
  cursorEffect: ['none', 'ring', 'sparkles', 'trail', 'crosshair'],
  usernameEffect: ['none', 'sparkle', 'shimmer', 'typewriter', 'glitch', 'glow_ice', 'rainbow'],
  overlayEffect: ['none', 'grain', 'scanlines', 'vignette', 'aurora', 'light_leak', 'silver'],
};

export function visualSettings(source: Look): Look {
  const style = { ...base, sceneId: 'none', overlayEffect: 'none' } as Look;
  for (const key of Object.keys(choices) as (keyof typeof choices)[]) {
    const value = source[key];
    if (typeof value === 'string' && (choices[key] as string[]).includes(value)) {
      Object.assign(style, { [key]: value });
    }
  }
  const bound = (n: number, min: number, max: number) =>
    Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min;
  style.cardOpacity = bound(source.cardOpacity, 40, 100);
  style.cardBlur = bound(source.cardBlur, 0, 24);
  style.borderRadius = bound(source.borderRadius, 4, 28);
  if (source.skin && Object.hasOwn(presets, source.skin)) style.skin = source.skin;
  if (source.design && validDesign(source.design)) style.design = source.design;
  if (source.appearance) style.appearance = appearance(decode(JSON.stringify(source.appearance)));
  if ('story' in source && typeof source.story === 'string') {
    const parts = decode(source.story);
    if (parts.enabled) {
      if (!style.sceneId || style.sceneId === 'none') style.skin = parts.skin as Skin;
      if (validDesign(parts.design)) style.design = parts.design;
      style.appearance = appearance(parts);
    }
  }
  return style;
}

export function customTemplate(name: string, style: Look, id: string): Template {
  return {
    name: name.trim().slice(0, 40),
    author: 'you',
    id,
    style: visualSettings(style),
    tier: 'Free',
    uses: 0,
    stars: 0,
  };
}

export function templateUrl(t: Template) {
  const url = new URL('/dashboard/templates', location.origin);
  if (catalogue.some((item) => item.id === t.id)) url.searchParams.set('id', t.id);
  else url.hash = encodeURIComponent(JSON.stringify({ name: t.name, style: visualSettings(t.style) }));
  return url.href;
}

export function readSharedTemplate(): Template | undefined {
  const url = new URL(location.href);
  if (!url.hash) return catalogue.find((t) => t.id === url.searchParams.get('id'));
  if (url.hash.length > 2500) return;
  try {
    const { name, style } = JSON.parse(decodeURIComponent(url.hash.slice(1)));
    if (typeof name === 'string' && name.trim() && style && typeof style === 'object') {
      return { ...customTemplate(name, style, 'shared'), author: 'shared' };
    }
  } catch {
    return;
  }
}

// Transfer visual choices only. Never include a profile's public or private content in a shared URL.
export function applyLook(draft: ProfileDoc, look: Look): ProfileDoc {
  const { skin, design = '', appearance: decor, ...style } = look;
  const settings = decode(draft.story);
  const scene = style.sceneId && style.sceneId !== 'none' ? style.sceneId : null;
  const selected = scene
    ? sceneStyle(scene, design, style.usernameEffect)
    : skin && Object.hasOwn(presets, skin)
      ? skinStyle(skin)
      : null;
  const next = selected
    ? {
        ...settings,
        design: '',
        caption: false,
        ...selected,
        ...(decor ? appearance(decode(JSON.stringify(decor))) : {}),
        enabled: true,
        backgrounds: '',
      }
    : { ...settings, enabled: false };
  return { ...draft, ...style, story: JSON.stringify(next) };
}
