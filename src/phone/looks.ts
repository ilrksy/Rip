import { sceneStyle, composition } from '../data/compositions';
import { SYNTH_TRACKS } from '../data/themes';
import { DEFAULT_PROFILES } from '../data/defaults';
import { catalogue, type Template } from '../data/gallery';
import { demoStory, defaults, handles, type Story } from '../story/model';
import type { ProfileDoc } from '../types';

// Keep author aliases separate from unique template routes (e.g. @hs4 has two designs).
const kuro = DEFAULT_PROFILES.find((p) => p.handle === 'kuro')!;
const rose: Template = {
  id: 'kuro',
  author: 'kuro',
  name: 'Ros Merah',
  tier: 'Free',
  uses: 0,
  stars: 0,
  style: {
    themeId: kuro.themeId,
    layoutMode: kuro.layoutMode,
    cardOpacity: kuro.cardOpacity,
    cardBlur: kuro.cardBlur,
    borderRadius: kuro.borderRadius,
    fontFamily: kuro.fontFamily,
    usernameEffect: kuro.usernameEffect,
    bgEffect: 'embers',
    cursorEffect: kuro.cursorEffect,
    overlayEffect: 'none',
    skin: 'rose',
    sceneId: 'none',
  },
};
export const looks = [
  ...catalogue.filter((t) => t.style.skin),
  rose,
  ...catalogue.filter((t) => !t.style.skin),
];
export function groupOf(t: Template) {
  return t.style.skin ? 'Profil' : t.author === 'rip' ? 'Remix Rip' : 'Panduan';
}
export function normalizeTag(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/^(?:https?:\/\/)?(?:www\.)?halo\.rip\//, '')
    .replace(/^[/#@]+/, '')
    .split(/[?#]/)[0]
    .replace(/\/+$/, '');
}
export function resolveLook(input: string) {
  const value = normalizeTag(input);
  return (
    looks.find((t) => t.id === value) ||
    looks.find((t) => t.author === value || t.name.toLowerCase() === value)
  );
}
export function searchLooks(input: string) {
  const value = normalizeTag(input);
  const exact = looks.filter((t) => t.author === value || t.id === value);
  return exact.length
    ? exact
    : looks.filter((t) =>
        [t.id, t.author, t.name, t.tags || ''].some((x) => x.toLowerCase().includes(value))
      );
}
export function label(t: Template) {
  return t.author === '—' || t.author === 'rip' ? t.name : '@' + t.author;
}
export function previewData(t: Template) {
  const { skin, appearance, design = '', ...style } = t.style;
  const base = DEFAULT_PROFILES.find((p) => p.handle === t.id) || DEFAULT_PROFILES[0];
  const handle = Object.hasOwn(handles, t.id)
    ? t.id
    : t.author === '—' || t.author === 'rip'
      ? t.id
      : t.author;
  const scene = t.style.sceneId || 'none';
  const recipe = scene !== 'none' ? composition(scene, design) : null;
  const pair = recipe?.layout === 'paired';
  const profile: ProfileDoc = {
    ...base,
    ...style,
    handle,
    displayName: skin ? (base.handle === t.id ? base.displayName : t.id) : label(t).replace(/^@/, ''),
    avatarUrl:
      t.id === 'rez'
        ? '/assets/mono-portrait.png'
        : t.id === 'fe4r'
          ? '/assets/sky-portrait.png'
          : t.portrait ||
            (scene === 'sky'
              ? '/assets/avatar-nova.jpg'
              : scene === 'maple'
                ? '/assets/avatar-ilrksy.jpg'
                : base.avatarUrl),
    enterScreenEnabled: true,
    enterScreenText: 'Click to enter',
    audioEnabled: true,
    audioTrackId: recipe ? SYNTH_TRACKS[recipe.track].id : base.audioTrackId,
    location: t.id === 'rez' ? 'testing' : '',
    views: skin ? base.views : t.uses,
    discordPresence: {
      enabled: t.id === 'rez' || pair,
      username: handle,
      status: 'offline',
      activity: '',
      details: '',
    },
    badges: skin
      ? base.badges
      : recipe?.layout === 'minimal' || recipe?.layout === 'banner'
        ? []
        : ['pro_verified'],
    links: skin
      ? base.links
      : recipe?.layout === 'minimal' || recipe?.layout === 'banner'
        ? []
        : base.links.slice(0, scene === 'maple' ? 4 : 3),
  };
  const story: Story = skin
    ? demoStory(t.id)
    : {
        ...defaults,
        ...sceneStyle(scene === 'none' ? 'fog' : scene, design, style.usernameEffect),
        sections: 'audio,music,comments',
        bio: t.id === 'yen' ? 'Best templates by @hs4' : t.id === 'asad' ? 'D1 @LARP' : t.name,
        rank: pair ? 'Not Found' : '',
        ...appearance,
      };
  return { profile, story };
}
