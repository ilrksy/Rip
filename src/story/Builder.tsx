import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Plus, ArrowLeft, ArrowRight } from 'lucide-react';
import { useRemote, embedded, Cover } from './Media';
import { Collectibles } from './Collectibles';
import { Decoration } from './Visuals';
import {
  skinStyle,
  visualOptions,
  sectionNames,
  decode,
  sections,
  presets,
  lines,
  type Item,
  type Story,
  type Section,
  type Skin,
} from './model';
import type { ProfileDoc } from '../types';
import { getAuthHeaders } from '../firebase';

type Props = {
  draft: ProfileDoc;
  patch: (v: Partial<ProfileDoc>) => void;
  tab: string;
  ms: boolean;
  trial?: number;
};
function MusicFinder({ s, change }: { s: Story; change: (v: Partial<Story>) => void }) {
  const [term, set] = useState(''),
    [q, find] = useState(''),
    [album, importId] = useState('');
  const result = useRemote('search', q);
  const imported = useRemote('album', album);
  const id = s.playlist.match(/^https:\/\/music\.apple\.com\/\w+\/album\/[^/]+\/(\d+)/)?.[1];
  function add(items: Item[]) {
    const next = Array.from(
      new Set([
        ...lines(s.favorites),
        ...items.map((x) =>
          [x.title, x.detail, x.image, x.url].map((t) => t?.replaceAll('|', ' ')).join(' | ')
        ),
      ])
    ).join('\n');
    if (next.length > 6000) return alert('Collection full. Remove an entry first.');
    change({ favorites: next });
  }
  return (
    <>
      <label>
        Spotify · Apple Music · YouTube · SoundCloud
        <input
          className="input"
          placeholder="https://…"
          value={s.playlist}
          onChange={(e) => {
            change({ playlist: e.target.value });
            importId('');
          }}
        />
      </label>
      {s.playlist && !embedded(s.playlist) && <small>Unsupported URL</small>}
      {id && (
        <button className="btn" onClick={() => importId(id)}>
          Find album tracks
        </button>
      )}
      {imported.message}
      {imported.items.length > 0 && (
        <button className="btn" onClick={() => add(imported.items)}>
          Add album · {imported.items.length}
        </button>
      )}
      <form
        className="builder-find"
        onSubmit={(e) => {
          e.preventDefault();
          find(term.trim());
        }}
      >
        <input
          className="input"
          placeholder="Song or artist"
          value={term}
          onChange={(e) => set(e.target.value)}
        />
        <button className="btn">Search</button>
      </form>
      <small>
        {result.message ||
          'Save titles, covers and links to Music. Only share recordings you have the right to use.'}
      </small>
      {result.items.map((it, i) => (
        <button className="btn builder-hit" key={i} onClick={() => add([it])}>
          <Cover item={it} />
          {it.title} · {it.detail}
          <Plus size={16} />
        </button>
      ))}
    </>
  );
}
export function Builder({ draft, patch, tab, ms, trial }: Props) {
  const s = decode(draft.story);
  const [sheet, turn] = useState(Math.max(0, Math.floor((s.decoration - 1) / 16)));
  const [notice, say] = useState('');
  const change = (v: Partial<Story>, extra: Partial<ProfileDoc> = {}) => {
    const next = { ...s, enabled: true, ...v };
    patch({ ...extra, story: JSON.stringify(next) });
  };
  const order = sections(s);
  const flip = (k: Section) =>
    change({ sections: (order.includes(k) ? order.filter((x) => x !== k) : [...order, k]).join(',') });
  const move = (i: number, j: number) => {
    const copy = order.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    change({ sections: copy.join(',') });
  };
  const field = (k: keyof Story, label: string, hint = '', rows = 0) => {
    const props = {
      value: String(s[k]),
      maxLength: k === 'lyrics' ? 16000 : rows ? 6000 : 512,
      placeholder: hint,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        change({ [k]: e.target.value }),
    };
    return (
      <label>
        {label}
        {rows ? (
          <textarea className="textarea" {...props} rows={rows} />
        ) : (
          <input className="input" {...props} />
        )}
      </label>
    );
  };
  const toggle = (k: keyof Story, label: string) => (
    <label className="builder-toggle">
      <input type="checkbox" checked={!!s[k]} onChange={(e) => change({ [k]: e.target.checked })} />
      {label}
    </label>
  );
  const choose = (k: keyof Story, label: string, keys: string[]) => (
    <label>
      {label}
      <select className="input" value={String(s[k])} onChange={(e) => change({ [k]: e.target.value })}>
        {keys.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  );
  const hints: Partial<Record<Section, string>> = {
    text: 'Your message',
    faq: 'Question | Answer',
    projects: 'Name | Description | Image URL | Project URL',
    gallery: 'Caption | Detail | Image URL',
    games: 'Game | Rank | Image URL | Profile URL',
    anime: 'Title | Year · TV | Poster URL | Link | Score',
    movies: 'Title | Year | Poster URL | Link | Score',
    music: 'Title | Artist | Artwork URL | Link',
  };
  return (
    <div className="builder">
      {toggle('enabled', ms ? 'Gunakan pembina bahagian' : 'Use section builder')}
      <small>
        {ms
          ? 'Mengubah tetapan di sini akan mengaktifkan pembina.'
          : 'Editing these options enables sections.'}
      </small>
      {tab === 'sections' && (
        <>
          {choose('layout', ms ? 'Susun atur' : 'Layout', ['snap', 'normal', 'compact'])}
          <div>
            {(
              [
                ...order,
                ...Object.keys(sectionNames).filter((k) => !order.includes(k as Section)),
              ] as Section[]
            ).map((k, i) => {
              const enabled = i < order.length;
              return (
                <div key={k} className={'builder-row ' + (enabled ? 'on' : '')}>
                  <button
                    onClick={() => flip(k)}
                    aria-label={(enabled ? 'Hide ' : 'Show ') + sectionNames[k]}
                  >
                    {enabled ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                  <b>{sectionNames[k]}</b>
                  {enabled && (
                    <>
                      <button
                        disabled={!i}
                        aria-label={'Move up ' + sectionNames[k]}
                        onClick={() => move(i, i - 1)}
                      >
                        <ChevronUp />
                      </button>
                      <button
                        disabled={i === order.length - 1}
                        aria-label={'Move down ' + sectionNames[k]}
                        onClick={() => move(i, i + 1)}
                      >
                        <ChevronDown />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <small>
            {ms
              ? 'Satu entri setiap baris. Projek menyokong sehingga 25 entri.'
              : 'One entry per line. Up to 25 projects. Use | to separate fields.'}
          </small>
          {order.map(
            (k) =>
              hints[k] && (
                <div key={k}>
                  {field(k === 'music' ? 'favorites' : (k as keyof Story), sectionNames[k], hints[k], 4)}
                  <small>{hints[k]}</small>
                </div>
              )
          )}
          {field('bio', 'Rotating bio', 'First line | Second line')}
          {field('zone', 'Time zone', 'Asia/Kuala_Lumpur')}
          {field('wallet', 'Public wallet address', 'Public address only')}
        </>
      )}
      {tab === 'assets' && (
        <>
          <h3>{ms ? 'Tema profil' : 'Profile themes'}</h3>
          <div className="builder-grid">
            {Object.entries(presets).map(([k, [name, fx, color]]) => (
              <button
                key={k}
                className="btn"
                aria-pressed={s.skin === k}
                onClick={() =>
                  change(
                    { ...skinStyle(k), design: '', caption: false },
                    { sceneId: 'none', bgEffect: fx, enterScreenEnabled: true }
                  )
                }
              >
                <span style={{ background: color }} />
                {name}
              </button>
            ))}
          </div>
          <Collectibles s={s} ms={ms} avatar={draft.avatarUrl} change={change} />
          <h3>{ms ? 'Kesan visual' : 'Visual effects'}</h3>
          <div className="rp-art-options">
            {choose('frameStyle', ms ? 'Garis bingkai' : 'Border', visualOptions.frameStyle)}
            <label>
              {ms ? 'Kejelasan garis' : 'Border opacity'} · {s.edgeAlpha}%
              <input
                type="range"
                min="0"
                max="100"
                value={s.edgeAlpha}
                onChange={(e) => change({ edgeAlpha: +e.target.value })}
              />
            </label>
            <label>
              {ms ? 'Kabur latar' : 'Background blur'} · {s.backgroundBlur}px
              <input
                type="range"
                min="0"
                max="24"
                value={s.backgroundBlur}
                onChange={(e) => change({ backgroundBlur: +e.target.value })}
              />
            </label>
            {choose('cardMotion', ms ? 'Gerakan kad' : 'Card motion', visualOptions.cardMotion)}
            {choose('iconStyle', ms ? 'Kesan ikon' : 'Icon effect', visualOptions.iconStyle)}
            {choose('filter', ms ? 'Penapis' : 'Filter', visualOptions.filter)}
            {choose('mouse', ms ? 'Kursor' : 'Mouse theme', visualOptions.mouse)}
            {choose('reveal', ms ? 'Animasi masuk' : 'Reveal', visualOptions.reveal)}
            {choose('intro', 'Intro', visualOptions.intro)}
            <label className="builder-toggle">
              <input
                type="checkbox"
                checked={draft.enterScreenEnabled}
                onChange={(e) => change({}, { enterScreenEnabled: e.target.checked })}
              />
              {ms ? 'Skrin masuk' : 'Show intro'}
            </label>
          </div>
          {toggle('showPlayer', ms ? 'Pemain pada kad' : 'Player below card')}
          {toggle('typeName', ms ? 'Taip nama' : 'Typewriter name')}
          <label>
            Accent
            <input
              type="color"
              value={s.accent || presets[s.skin as Skin][2]}
              onChange={(e) => change({ accent: e.target.value })}
            />
          </label>
          {toggle('badgeMono', 'Monochrome badges')}
          {toggle('glow', 'Glow & animated frame')}
          {toggle('motion', 'Motion')}
          {toggle('reactive', 'Pulse while playing')}
          {toggle('avatarRound', 'Round avatar')}
          {field('font', 'Custom font · HTTPS', 'https://…/font.woff2')}
          {field('pointer', 'Custom cursor · HTTPS', 'https://…/cursor.png')}
          <label>
            Particle presets
            <select className="input" value={s.fx} onChange={(e) => change({ fx: +e.target.value })}>
              <option value="0">Off</option>
              {Array.from({ length: 56 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {['Spark', 'Snow', 'Star', 'Orbit', 'Bloom', 'Comet', 'Cross', 'Dust'][i % 8]} ·{' '}
                  {['Silver', 'Pink', 'Ice', 'Violet', 'Gold', 'Mint', 'Rose'][Math.floor(i / 8)]}
                </option>
              ))}
            </select>
          </label>
          {field('backgrounds', 'Images / videos · one HTTPS URL per line', 'https://…/video.mp4', 3)}
          <label>
            Seconds per background
            <input
              type="number"
              className="input"
              min={3}
              max={180}
              value={s.interval}
              onChange={(e) => change({ interval: +e.target.value })}
            />
          </label>
          {toggle('loop', 'Loop')}
          {toggle('shuffle', 'Shuffle')}
          <h3>Avatar · {s.decoration || 'Off'}</h3>
          <small>640 Rip variations · 8 designs × 8 densities × 10 colours</small>
          <div className="builder-frames">
            {Array.from({ length: 16 }, (_, i) => sheet * 16 + i + 1).map((n) => (
              <button
                key={n}
                aria-label={'Frame ' + n}
                aria-pressed={s.decoration === n}
                onClick={() =>
                  change({ decoration: n, avatarArt: '', avatarRound: true, discordAvatar: false })
                }
              >
                <img src={draft.avatarUrl} alt="" />
                <Decoration value={n} />
              </button>
            ))}
          </div>
          <div className="builder-find">
            <button className="btn" onClick={() => change({ decoration: 0 })}>
              Off
            </button>
            <button
              aria-label="Previous frames"
              className="btn"
              disabled={!sheet}
              onClick={() => turn(sheet - 1)}
            >
              <ArrowLeft />
            </button>
            {sheet + 1}/40
            <button
              aria-label="Next frames"
              className="btn"
              disabled={sheet === 39}
              onClick={() => turn(sheet + 1)}
            >
              <ArrowRight />
            </button>
          </div>
        </>
      )}
      {tab === 'services' && (
        <>
          <h3>Discord</h3>
          <small>
            Only enter public IDs. Activity shared via Lanyard may be visible to anyone who knows your ID.
          </small>
          <label>
            Discord ID
            <input
              className="input"
              value={/^\d+$/.test(draft.discordPresence?.username) ? draft.discordPresence.username : ''}
              onChange={(e) =>
                change(
                  {},
                  {
                    discordPresence: {
                      ...draft.discordPresence,
                      enabled: !!e.target.value,
                      username: e.target.value.replace(/\D/g, '').slice(0, 20),
                    },
                  }
                )
              }
            />
          </label>
          {toggle('activities', 'Display activity')}
          {toggle('discordAvatar', 'Discord avatar & decoration')}
          {toggle('spotify', 'Spotify live')}
          {field('invite', 'Discord invite', 'https://discord.gg/…')}
          <h3>Collections</h3>
          <small>
            Enable matching sections. Live data loads on the public page. Keys stay on the server.
          </small>
          {field('anilist', 'AniList username')}
          {field('tmdb', 'TMDB list ID')}
          {field('trakt', 'Trakt username / list (alternative)', 'user/list-slug')}
          {field('lastfm', 'Last.fm username')}
          {field('roblox', 'Roblox user ID')}
          {field('riot', 'Riot ID', 'name#tag')}
          {choose('region', 'Region', ['ap', 'eu', 'na', 'kr', 'latam', 'br'])}
          {field('rank', 'Valorant · manual', 'Rank · RR · Level')}
          {field('tracker', 'Tracker profile', 'https://tracker.gg/…')}
          <h3>Music</h3>
          {choose('player', 'Player', ['lyrics', 'compact'])}
          {choose('align', 'Lyrics', ['center', 'left'])}
          {toggle('coverRound', 'Round cover')}
          {toggle('caption', ms ? 'Lirik pada kad' : 'Inline lyrics')}
          {field(
            'audioList',
            'Your audio files · MP3 / MP4',
            'Title | Artist | Cover URL | HTTPS audio URL',
            4
          )}
          {field(
            'lyrics',
            ms
              ? 'Lirik LRC · guna [track:2] untuk lagu kedua'
              : 'Synced lyrics · use [track:2] for the second song',
            '[00:02.00] First line\n[track:2]\n[00:01.50] Next song',
            5
          )}
          <MusicFinder s={s} change={change} />
          {field('favorites', 'Manual favorites', 'Title | Artist | Cover URL | Link', 4)}
          <h3>Custom CSS · Pro</h3>
          {trial ? (
            <small>
              {trial > Date.now() ? 'Trial ends ' + new Date(trial).toLocaleString() : 'Trial ended'}
            </small>
          ) : (
            <button
              className="btn"
              onClick={async () => {
                try {
                  const r = await fetch('/api/trial', { method: 'POST', headers: await getAuthHeaders() });
                  say(r.ok ? 'Trial active' : r.status === 401 ? 'Sign in first' : 'Trial unavailable');
                } catch {
                  say('Unavailable');
                }
              }}
            >
              Try custom CSS · 3 days
            </button>
          )}
          {notice && <small>{notice}</small>}
        </>
      )}
    </div>
  );
}
