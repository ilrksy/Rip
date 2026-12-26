import type { ProfileDoc } from '../types';
import type { Story, Skin } from '../story/model';

// Geometry and playback are shared by the gallery, Studio and the phone preview.
type Scene = Exclude<ProfileDoc['sceneId'], undefined | 'none'>;
type Layout = 'banner' | 'paired' | 'portrait' | 'minimal' | 'terminal' | 'split' | 'wings' | 'glass';
type Strip = 'eyes' | 'roses' | 'street' | 'wings' | 'none';
type Recipe = {
  layout: Layout;
  strip: Strip;
  accent: string;
  track: number;
  reveal: string;
  caption?: boolean;
  round?: boolean;
};
const scenes: Record<Scene, Recipe> = {
  maple: { layout: 'paired', strip: 'eyes', accent: '#ff73bf', track: 1, reveal: 'cascade' },
  sky: { layout: 'paired', strip: 'roses', accent: '#f6fbff', track: 0, reveal: 'rise', caption: true },
  winter: { layout: 'banner', strip: 'street', accent: '#fff', track: 2, reveal: 'fade' },
  onyx: { layout: 'wings', strip: 'none', accent: '#eeeeee', track: 2, reveal: 'zoom', round: false },
  roses: { layout: 'portrait', strip: 'none', accent: '#ff88b7', track: 3, reveal: 'cascade' },
  night: { layout: 'glass', strip: 'none', accent: '#ba99ff', track: 2, reveal: 'zoom' },
  cloud: { layout: 'portrait', strip: 'none', accent: '#e9f7ff', track: 0, reveal: 'rise' },
  fog: { layout: 'minimal', strip: 'none', accent: '#f1f1f3', track: 2, reveal: 'fade' },
};
const designs: Record<string, Partial<Recipe>> = {
  'guide-0': { layout: 'minimal', round: false },
  'guide-1': { layout: 'split', strip: 'wings', accent: '#f6c181', track: 3 },
  'guide-2': { layout: 'banner', strip: 'eyes', round: false, reveal: 'zoom' },
  'guide-3': { layout: 'glass', accent: '#55fda6', track: 3, reveal: 'cascade' },
  'guide-4': { layout: 'portrait', strip: 'roses', accent: '#ffbde1', track: 1 },
  'guide-5': { layout: 'glass', accent: '#c6a1ff', caption: true },
  'guide-6': { layout: 'terminal', accent: '#81ff93', track: 3, round: false },
  'guide-7': { layout: 'split', strip: 'street', round: false, reveal: 'rise' },
  'guide-8': { layout: 'portrait', caption: true },
  'guide-9': { layout: 'glass', strip: 'none', accent: '#ffa5c8', track: 1 },
};
const remix: Layout[] = [
  'split',
  'portrait',
  'banner',
  'minimal',
  'terminal',
  'paired',
  'glass',
  'wings',
  'portrait',
];
export const validDesign = (id: string) => Object.hasOwn(designs, id) || /^mix-[0-8]$/.test(id);
export function composition(scene: Scene, id: string): Recipe {
  const base = scenes[scene];
  if (Object.hasOwn(designs, id)) return { ...base, ...designs[id] };
  if (!/^mix-[0-8]$/.test(id)) return base;
  const row = Number(id.slice(-1)),
    layout = remix[row];
  return {
    ...base,
    layout,
    strip:
      layout === 'banner' || layout === 'paired' ? (base.strip === 'none' ? 'wings' : base.strip) : 'none',
    caption: row === 2 || row === 6,
    round: layout !== 'terminal' && layout !== 'split',
    reveal: ['rise', 'fade', 'zoom', 'cascade'][row % 4],
    track: (base.track + row) % 4,
    accent: row === 4 ? '#9afbd4' : row === 7 ? '#f4f1eb' : base.accent,
  };
}
const sceneSkin: Record<Scene, Skin> = {
  sky: 'pastel',
  maple: 'rose',
  winter: 'snow',
  onyx: 'birds',
  fog: 'birds',
  cloud: 'pastel',
  night: 'birds',
  roses: 'rose',
};
export function sceneStyle(
  scene: Scene,
  id: string,
  username: ProfileDoc['usernameEffect']
): Partial<Story> {
  const recipe = composition(scene, id);
  return {
    enabled: true,
    design: id,
    skin: sceneSkin[scene],
    accent: recipe.accent === '#fff' ? '#ffffff' : recipe.accent,
    avatarRound: recipe.round !== false,
    showPlayer: true,
    cardMotion: recipe.layout === 'minimal' ? 'still' : 'tilt',
    reveal: recipe.reveal,
    glow: ['paired', 'glass', 'terminal'].includes(recipe.layout),
    typeName: username === 'typewriter',
    iconStyle: recipe.layout === 'wings' ? 'bloom' : recipe.layout === 'portrait' ? 'float' : 'classic',
    frameStyle: 'classic',
    intro: recipe.layout === 'terminal' ? 'pulse' : 'default',
    mouse: 'default',
    coverRound: recipe.layout === 'portrait',
    caption: !!recipe.caption,
    badgeMono: true,
  };
}
