import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import data from './collectibles.json';
import frameBounds from './frame-bounds.json';
const bounds: Record<string, (number | string)[]> = frameBounds;
export function frameSpace(id: string) {
  const size = bounds['frame:' + id];
  if (!size) return;
  const edge = (pct: string | number) => 'min(' + pct + 'cqw, ' + Number(pct) * 6.2 + 'px, 16cqh)';
  return { '--rim-top': edge(size[0]), '--rim-bottom': edge(size[1]) } as React.CSSProperties;
}
// Discord supplies static profile border layers. Rip animates their highlights locally.
function frameEffect(name: string) {
  if (/rose|garden|sakura|flower|bunny|mariposa|spring|fall forag|pond pals/i.test(name)) return 'petals';
  if (/ocean|bubble|summer|ribbit/i.test(name)) return 'water';
  if (/dragon|hades|vengeance|dead|eclipse|chaos/i.test(name)) return 'embers';
  return 'glint';
}
import { useReduced } from './Visuals';
import type { Story } from './model';

declare const __LOCAL_DECOR__: boolean;

const targets = {
  avatarArt: ['Avatar', 'Avatar', 'avatar'],
  widgetArt: ['Discord', 'Discord', 'avatar'],
  frameArt: ['Frame', 'Bingkai', 'border'],
  profileArt: ['Card FX', 'Kesan kad', 'effect'],
  nameArt: ['Name', 'Nama', 'plate'],
};
type Slot = keyof typeof targets;
const seasonal =
  /autumn|winter|spring|summer|lunar new year|horse|spooky|valentines|day of the dead|día de muertos|^fall|sunkissed|love xp|christmas|santa|halloween|festival|festive|firecrackers/i;
const items = data.items.map(([id, type, name, group, layers]) => ({
  id,
  type,
  name,
  group,
  layers: layers?.split(',') || [],
  event: seasonal.test(group + ' ' + name),
}));
const avatars = new Map(items.filter((item) => item.type === 'avatar').map((item) => [item.name, item]));
// A suggestion never changes the current avatar until the user taps it.
const matches: [RegExp, string][] = [
  [/sakura|spring/i, 'The Tune of Spring'],
  [/kawaii cat|meow meow/i, 'Cat Ears'],
  [/crystals|prism|neon/i, 'Neon Glow (Amethyst)'],
  [/dragon|tiger|tilcayo/i, 'Lunar Lanterns'],
  [/roses/i, 'Dark Roses (White)'],
  [/bunny/i, 'Mochi Bunny (Pink)'],
  [/ocean|bubble|pond|summer|ribbit/i, 'Bubble'],
  [/fall|autumn/i, 'Autumn Foliage'],
  [/vengeance|eclipse|noir|dead|jersey|watching|wraith|mothman|hades/i, 'Black Hole'],
  [/mariposa|flower/i, 'Blue Fairy Sprites'],
  [/skyline|retro/i, 'Neon Glow'],
  [/star|galaxy|lunar/i, 'Stardust'],
];
function pairedAvatar(name: string) {
  return (
    avatars.get(name) ||
    avatars.get(matches.find(([pattern]) => pattern.test(name))?.[1] || 'Falling Stars')
  );
}
const byId = new Map(items.map((item) => [item.id, item]));
const files: Record<string, string[]> = data.files;
function still(id: string) {
  return '/assets/decor/still/' + id + '.webp';
}
function animated(id: string) {
  if (data.samples.includes(id)) return '/assets/decor/sample/' + id + '.png';
  if (__LOCAL_DECOR__) return '/assets/decor/live/' + id + '.png';
  return data.origin + files[id][0].split('/').map(encodeURIComponent).join('/');
}

export function Art({ slot, id, paused = false }: { slot: Slot; id: string; paused?: boolean }) {
  const item = byId.get(id);
  if (!item || targets[slot][2] !== item.type) return null;
  if (item.layers.length)
    return (
      <span
        aria-hidden
        className="rp-art-border"
        data-art={id}
        data-shine={paused ? undefined : frameEffect(item.name)}
      >
        {item.layers.map((layer) => {
          // Edge, file id and the position of the artwork within the transparent layer.
          const [key, offset] = layer.split(':');
          const [edge = key[0], inner, scale] = bounds[key.slice(1)] || [];
          const shift = edge !== 's' && ('tu'.includes(String(edge)) ? '-' : '') + (inner ?? offset) + '%';
          return (
            <img
              key={key}
              alt=""
              data-edge={edge}
              style={
                shift
                  ? ({
                      transform: 'translateY(' + shift + ')',
                      '--height-scale': scale,
                    } as React.CSSProperties)
                  : undefined
              }
              src={still(key.slice(1))}
            />
          );
        })}
        {!paused && (
          <span className="rp-rim-dust">
            {[12, 32, 49, 72, 88, 18, 44, 61, 85].map((left, i) => (
              <i
                key={i}
                style={{
                  left: left + '%',
                  animationDelay: -0.91 * i + 's',
                  animationDuration: 3.8 + (i % 4) * 0.72 + 's',
                }}
              />
            ))}
          </span>
        )}
      </span>
    );
  const src = paused ? still(id) : animated(id);
  return (
    <img
      key={src}
      className={'rp-art rp-' + item.type + '-art'}
      alt=""
      aria-hidden
      data-art={id}
      src={src}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={(e) => {
        if (e.currentTarget.dataset.fallback) return;
        e.currentTarget.dataset.fallback = 'true';
        e.currentTarget.src = still(id);
      }}
    />
  );
}

export function Collectibles({
  s,
  change,
  ms,
  avatar,
}: {
  s: Story;
  change: (v: Partial<Story>) => void;
  ms: boolean;
  avatar: string;
}) {
  const [slot, choose] = useState<Slot>('avatarArt');
  const [find, search] = useState(''),
    [group, filter] = useState(''),
    [page, turn] = useState(0);
  const [hover, peek] = useState('');
  const paused = useReduced() || !s.motion;
  const all = items.filter((it) => it.type === targets[slot][2]);
  const groups = Array.from(new Set(all.map((it) => it.group))).sort();
  const result = all.filter(
    (it) =>
      (group === 'events' ? it.event : !group || it.group === group) &&
      (it.name + ' ' + it.group).toLowerCase().includes(find.trim().toLowerCase())
  );
  const current = byId.get(s[slot]);
  const match = slot === 'frameArt' && current ? pairedAvatar(current.name) : null;
  function select(id: string) {
    change(
      slot === 'avatarArt' && id ? { avatarArt: id, avatarRound: true, decoration: 0 } : { [slot]: id }
    );
  }
  const count = 12;
  return (
    <section className="rp-library">
      <header>
        <h3>Discord Decorations</h3>
        <small>
          {ms ? 'Koleksi Rip' : 'Rip collection'} · {items.length.toLocaleString('en')}
        </small>
      </header>
      <div className="rp-library-tabs">
        {(Object.keys(targets) as Slot[]).map((key) => (
          <button
            key={key}
            data-slot={key}
            aria-pressed={slot === key}
            onClick={() => {
              choose(key);
              turn(0);
              filter('');
              search('');
              peek('');
            }}
          >
            {targets[key][ms ? 1 : 0]}
            {s[key] && <i />}
          </button>
        ))}
      </div>
      <div className="rp-art-info">
        {slot === 'frameArt' ? (
          <label>
            <input
              type="checkbox"
              checked={s.frameMotion}
              onChange={(e) => change({ frameMotion: e.target.checked })}
            />
            {ms ? 'Animasi Rip pada bingkai statik' : 'Rip animation on static frames'}
          </label>
        ) : ms ? (
          'Animasi asal · pilih untuk cuba'
        ) : (
          'Original animation · select to play'
        )}
        {paused && <small>{ms ? 'Gerakan dimatikan' : 'Motion off'}</small>}
      </div>
      <div className="rp-art-filter">
        <label>
          <Search size={15} />
          <input
            aria-label="Search decorations"
            type="search"
            value={find}
            placeholder={ms ? 'Cari hiasan' : 'Search decorations'}
            onChange={(e) => {
              turn(0);
              search(e.target.value);
            }}
          />
        </label>
        <select
          aria-label="Collection"
          value={group}
          onChange={(e) => {
            turn(0);
            filter(e.target.value);
          }}
        >
          <option value="">
            {ms ? 'Semua' : 'All'} ({all.length})
          </option>
          {all.some((x) => x.event) && <option value="events">✦ {ms ? 'Acara' : 'Events'}</option>}
          {groups.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="rp-library-selected" aria-live="polite">
        {current ? (
          <>
            <span>{current.name}</span>
            <button aria-label="Remove decoration" onClick={() => select('')}>
              <X size={16} />
              {ms ? 'Buang' : 'Remove'}
            </button>
          </>
        ) : (
          <small>{ms ? 'Pilih untuk cuba pada profil' : 'Choose a style to preview on your profile'}</small>
        )}
      </div>
      {match && (
        <button
          type="button"
          className="rp-match"
          aria-pressed={s.avatarArt === match.id}
          onClick={() =>
            change(
              s.avatarArt === match.id
                ? { avatarArt: '' }
                : { avatarArt: match.id, avatarRound: true, decoration: 0 }
            )
          }
        >
          <img src={still(match.id)} alt="" width="28" height="28" />
          <span>
            {ms ? 'Padankan avatar' : 'Pair avatar'} · {match.name}
          </span>
          {s.avatarArt === match.id && <Check size={15} />}
        </button>
      )}
      <div className="rp-art-grid">
        {result.slice(page * count, page * count + count).map((it) => (
          <button
            key={it.id}
            data-kind={it.type}
            aria-pressed={it.id === s[slot]}
            aria-label={it.name}
            title={it.name + ' · ' + it.group}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') peek(it.id);
            }}
            onPointerLeave={() => peek('')}
            onFocus={() => peek(it.id)}
            onBlur={() => peek('')}
            onClick={() => select(it.id)}
          >
            <span className="rp-art-swatch">
              {it.type === 'avatar' && <img src={avatar} alt="" />}
              <Art
                slot={slot}
                id={it.id}
                paused={
                  paused ||
                  (slot === 'frameArt' && !s.frameMotion) ||
                  (it.id !== hover && it.id !== s[slot])
                }
              />
              {it.type === 'plate' && <b>Rip</b>}
            </span>
            {it.id === s[slot] && <Check size={15} />}
            <span>{it.name}</span>
          </button>
        ))}
      </div>
      {!result.length && <p>{ms ? 'Tiada padanan' : 'No matching decorations'}</p>}
      <footer>
        <button aria-label="Previous decorations" disabled={page === 0} onClick={() => turn(page - 1)}>
          <ChevronLeft size={18} />
        </button>
        <small>
          {result.length} {ms ? 'pilihan' : 'styles'} · {page + 1} /{' '}
          {Math.max(1, Math.ceil(result.length / count))}
        </small>
        <button
          aria-label="Next decorations"
          disabled={(page + 1) * count >= result.length}
          onClick={() => turn(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </footer>
      {slot === 'widgetArt' && (
        <small>{ms ? 'Dipaparkan pada widget Discord sahaja.' : 'Shown on the Discord widget only.'}</small>
      )}
    </section>
  );
}
