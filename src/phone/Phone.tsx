import { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  Layers,
  WandSparkles,
  RotateCcw,
  Play,
  EyeOff,
  Search,
  Check,
  Maximize2,
  SlidersHorizontal,
  ScanLine,
  X,
  Film,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { StoryProfile } from '../story/StoryProfile';
import { Collectibles } from '../story/Collectibles';
import { decode, visualOptions, type Story } from '../story/model';
import { looks, searchLooks, groupOf, resolveLook, label, previewData } from './looks';
import type { Template } from '../data/gallery';
import '../styles/gallery.css';
import './phone.css';

const tabs = [
  ['Templat', Layers],
  ['Hiasan', WandSparkles],
  ['Kesan', SlidersHorizontal],
  ['Banding', ScanLine],
] as const;
const options: Record<keyof typeof visualOptions, string> = {
  frameStyle: 'Sempadan',
  iconStyle: 'Ikon',
  filter: 'Penapis',
  reveal: 'Kemunculan',
  intro: 'Intro',
  mouse: 'Kursor',
  cardMotion: 'Gerakan kad',
};
function route() {
  const part = location.hash.slice(1) || location.pathname.replace(/^\/preview\//, '');
  return resolveLook(part) || looks[0];
}
const ranges = [
  ['edgeAlpha', 'Kejelasan garis', 0, 100, '%'],
  ['borderRadius', 'Jejari sudut', 4, 28, 'px'],
  ['cardBlur', 'Kabur kad', 0, 24, 'px'],
  ['backgroundBlur', 'Kabur latar', 0, 24, 'px'],
  ['cardOpacity', 'Kelegapan kad', 40, 100, '%'],
] as const;
function initial(t: Template) {
  const {
    story,
    profile: { cardBlur, cardOpacity, borderRadius },
  } = previewData(t);
  return { ...story, cardBlur, cardOpacity, borderRadius };
}
function saved(t: Template) {
  const base = initial(t);
  try {
    const raw = localStorage.getItem('rip:phone:1:' + t.id);
    if (!raw) return base;
    const overrides = JSON.parse(raw);
    const s = decode(raw);
    for (const [key, , min, max] of ranges) {
      if (Number.isFinite(overrides[key]))
        base[key] = Math.max(min, Math.min(max, Math.round(overrides[key])));
    }
    for (const k of [
      ...Object.keys(visualOptions),
      'avatarArt',
      'widgetArt',
      'frameArt',
      'frameMotion',
      'profileArt',
      'nameArt',
      'motion',
      'typeName',
      'avatarRound',
      'showPlayer',
      'caption',
      'coverRound',
      'decoration',
      'fx',
      'glow',
      'reactive',
      'badgeMono',
      'accent',
    ]) {
      if (Object.hasOwn(overrides, k)) Object.assign(base, { [k]: s[k as keyof Story] });
    }
  } catch {}
  return base;
}
function Gallery({ choice, select }: { choice: Template; select: (v: Template) => void }) {
  const [term, query] = useState(''),
    [group, filter] = useState('Semua');
  const visible = searchLooks(term).filter((t) => group === 'Semua' || group === groupOf(t));
  return (
    <>
      <label className="ph-search">
        <Search size={16} />
        <input
          type="search"
          aria-label="Cari templat"
          value={term}
          onChange={(e) => query(e.target.value)}
          placeholder="Cari @rez, halo.rip/rez atau nama"
        />
      </label>
      <div className="ph-tags">
        {['Semua', 'Profil', 'Panduan', 'Remix Rip'].map((g) => (
          <button key={g} aria-pressed={group === g} onClick={() => filter(g)}>
            {g}
          </button>
        ))}
        <small>{visible.length}</small>
      </div>
      <div className="ph-list">
        {visible.map((t) => (
          <button key={t.id} data-look={t.id} onClick={() => select(t)} aria-pressed={choice.id === t.id}>
            <span
              className="ph-sample"
              data-photo={t.style.skin || t.style.sceneId}
              style={
                t.style.skin
                  ? {
                      backgroundImage: 'url(' + previewData(t).profile.avatarUrl + ')',
                      backgroundSize: 'cover',
                    }
                  : undefined
              }
            />
            <span>
              {t.name}
              <small>
                {t.author === '—' ? 'Tanpa tag' : '@' + t.author} · {groupOf(t)}
              </small>
            </span>
            {choice.id === t.id ? <Check size={16} /> : <ChevronRight size={15} />}
          </button>
        ))}
      </div>
      {!visible.length && <p>Tiada padanan. Cuba nama atau tag lain.</p>}
    </>
  );
}
export default function Phone() {
  const [t, choose] = useState(route),
    [s, set] = useState(() => saved(t));
  const [entered, enter] = useState(false),
    [panel, show] = useState(-1),
    [replay, restart] = useState(0),
    [clean, hide] = useState(false);
  const [video, attach] = useState(''),
    [opacity, mix] = useState(45),
    [scale, zoom] = useState(100),
    [y, shift] = useState(0);
  const [size, measure] = useState(''),
    [note, notify] = useState('');
  const [playback, resume] = useState<{ running: boolean; volume: number }>();
  const stage = useRef<HTMLDivElement>(null),
    clip = useRef<HTMLVideoElement>(null);
  const { profile: p } = previewData(t);
  p.cardBlur = s.cardBlur;
  p.cardOpacity = s.cardOpacity;
  p.borderRadius = s.borderRadius;
  if (s.widgetArt && p.discordPresence) p.discordPresence.enabled = true;
  function change(v: Partial<typeof s>) {
    const next = { ...s, ...v };
    set(next);
    try {
      localStorage.setItem('rip:phone:1:' + t.id, JSON.stringify(next));
    } catch {
      notify('Tetapan sementara sahaja');
    }
  }
  function pick(next: Template, write = true) {
    if (write && next.id !== t.id) {
      const path =
        !['https:', 'http:'].includes(location.protocol) || location.pathname.endsWith('.html')
          ? '#' + next.id
          : (/^\/preview(?:\/|$)/.test(location.pathname) ? '/preview/' : '/') + next.id;
      try {
        history.pushState(null, '', path);
      } catch {}
    }
    const audio = stage.current?.querySelector('audio');
    resume(audio ? { running: write && (!entered || !audio.paused), volume: audio.volume } : undefined);
    choose(next);
    set(saved(next));
    enter(true);
    show(-1);
    hide(false);
    restart((n) => n + 1);
  }
  useEffect(() => {
    const historyChanged = () => pick(route(), false);
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        show(-1);
        hide(false);
      }
    };
    window.addEventListener('popstate', historyChanged);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('popstate', historyChanged);
      window.removeEventListener('keydown', escape);
    };
  }, []);
  useEffect(() => {
    document.title = label(t) + ' · Rip';
  }, [t]);
  useEffect(() => {
    const el = stage.current?.querySelector<HTMLElement>('.rp-main');
    if (!el) return;
    const stageEl = stage.current!;
    const controls = stageEl.parentElement?.querySelector<HTMLElement>('.ph-controls');
    const fit = () => {
      const h = el.offsetHeight,
        w = el.offsetWidth;
      measure(w + ' × ' + h + ' px');
      const portrait =
        window.innerWidth < 1000 && !(window.innerHeight <= 520 && window.innerWidth > window.innerHeight);
      const height =
        panel >= 0 && controls && portrait ? controls.getBoundingClientRect().top : window.innerHeight;
      const stack = el.parentElement!;
      const ratio =
        panel >= 0 && portrait ? Math.min(1, (height - 16) / Math.max(h, stack.offsetHeight)) : 1;
      stageEl.style.setProperty('--fit', String(Math.max(0.1, ratio)));
      stageEl.style.setProperty('--shift', (height - window.innerHeight) / 2 + 'px');
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    ro.observe(el.parentElement!);
    if (controls) ro.observe(controls);
    ro.observe(stageEl);
    fit();
    return () => ro.disconnect();
  }, [replay, t, panel, s.frameArt, clean]);
  useEffect(
    () => () => {
      if (video) URL.revokeObjectURL(video);
    },
    [video]
  );
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => notify(''), 2400);
    return () => clearTimeout(id);
  }, [note]);
  function start() {
    resume(undefined);
    restart((n) => n + 1);
    show(-1);
    enter(false);
  }
  function open(i: number) {
    const n = i === panel ? -1 : i;
    show(n);
    if (n !== -1) {
      if (!entered)
        resume({ running: true, volume: stage.current?.querySelector('audio')?.volume ?? 0.34 });
      enter(true);
      stage.current?.querySelector('.rp-scroll')?.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
  const index = looks.indexOf(t);
  return (
    <main className="ph" data-tune={panel === 2} data-sheet={panel >= 0} data-clean={clean}>
      <div className="ph-stage" ref={stage}>
        <StoryProfile
          key={t.id + '-' + replay}
          profile={p}
          playback={playback}
          story={s}
          previewMode
          entered={entered}
          enter={() => enter(true)}
          lang="ms"
          discord={{ presence: p.discordPresence, connected: false, requested: false }}
          kudos={0}
          starred={false}
          onNavigate={() => show(0)}
          onToast={notify}
          handleKudos={() => {}}
          handleLinkClick={() => {}}
          comments={<p>Pratonton tempatan · @{p.handle}</p>}
          customStyle={{}}
        />
        {video && (
          <video
            className="ph-clip"
            src={video}
            ref={clip}
            playsInline
            muted
            loop
            onError={() => notify('Video tidak dapat dimainkan dalam pelayar ini.')}
            style={{
              opacity: opacity / 100,
              transform: 'translateY(' + y + '%) scale(' + scale / 100 + ')',
            }}
          />
        )}
      </div>
      {note && (
        <div className="ph-status" role="status">
          {note}
        </div>
      )}
      {!clean ? (
        <>
          <div className="ph-head">
            <button
              onClick={() => pick(looks[(index + looks.length - 1) % looks.length])}
              aria-label="Templat sebelumnya"
            >
              <ChevronLeft />
            </button>
            <button onClick={() => open(0)}>
              {label(t)}
              <ChevronDown size={14} />
            </button>
            <button onClick={() => pick(looks[(index + 1) % looks.length])} aria-label="Templat seterusnya">
              <ChevronRight />
            </button>
          </div>
          <div className="ph-controls">
            {panel >= 0 && (
              <aside key={panel} className="ph-panel" aria-label={tabs[panel][0]}>
                <header>
                  <b>{tabs[panel][0]}</b>
                  <small aria-label="Saiz kad">{size}</small>
                  {panel === 1 || panel === 2 ? (
                    <button aria-label="Tetap semula" onClick={() => change(initial(t))}>
                      <RotateCcw size={16} />
                    </button>
                  ) : null}
                  <button onClick={() => show(-1)} aria-label="Tutup">
                    <X size={19} />
                  </button>
                </header>
                <div className="ph-body">
                  {panel === 0 && <Gallery choice={t} select={pick} />}
                  {panel === 1 && <Collectibles s={s} ms change={change} avatar={p.avatarUrl} />}
                  {panel === 2 && (
                    <div className="ph-options">
                      {ranges.map(([key, title, min, max, unit]) => (
                        <label key={key} className="ph-range">
                          <span>
                            {title}{' '}
                            <output>
                              {s[key]}
                              {unit}
                            </output>
                          </span>
                          <input
                            aria-label={title}
                            type="range"
                            min={min}
                            max={max}
                            value={s[key]}
                            style={{
                              backgroundSize: ((s[key] - min) / (max - min)) * 100 + '% 3px,100% 3px',
                            }}
                            onChange={(e) => change({ [key]: +e.target.value })}
                          />
                        </label>
                      ))}
                      {(Object.keys(visualOptions) as (keyof typeof visualOptions)[]).map((k) => (
                        <label key={k}>
                          {options[k]}
                          <select value={s[k]} onChange={(e) => change({ [k]: e.target.value })}>
                            {visualOptions[k].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        </label>
                      ))}
                      <label>
                        Zarah
                        <select value={s.fx} onChange={(e) => change({ fx: +e.target.value })}>
                          <option value={0}>Tiada</option>
                          {Array.from({ length: 56 }, (_, i) => (
                            <option key={i} value={i + 1}>
                              {['Spark', 'Snow', 'Star', 'Orbit', 'Bloom', 'Comet', 'Cross', 'Dust'][i % 8]}{' '}
                              · {Math.floor(i / 8) + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Corak avatar Rip
                        <select
                          value={s.decoration ? 1 + ((s.decoration - 1) % 8) : 0}
                          onChange={(e) => {
                            const shape = +e.target.value;
                            change(
                              shape
                                ? {
                                    decoration: shape + Math.floor(Math.max(0, s.decoration - 1) / 8) * 8,
                                    avatarArt: '',
                                    avatarRound: true,
                                  }
                                : { decoration: 0 }
                            );
                          }}
                        >
                          <option value={0}>Tiada</option>
                          {[
                            'Bintang',
                            'Berlian',
                            'Bulat',
                            'Mahkota',
                            'Kelopak',
                            'Anak panah',
                            'Lengkung',
                            'Pancaran',
                          ].map((x, i) => (
                            <option key={x} value={i + 1}>
                              {x}
                            </option>
                          ))}
                        </select>
                      </label>
                      {s.decoration > 0 && (
                        <>
                          <label>
                            Kepadatan
                            <select
                              value={Math.floor((s.decoration - 1) / 8) % 8}
                              onChange={(e) =>
                                change({
                                  decoration:
                                    1 +
                                    ((s.decoration - 1) % 8) +
                                    8 * +e.target.value +
                                    64 * Math.floor((s.decoration - 1) / 64),
                                })
                              }
                            >
                              {[3, 4, 6, 8, 10, 12, 16, 24].map((x, i) => (
                                <option key={x} value={i}>
                                  {x}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Warna corak
                            <select
                              value={Math.floor((s.decoration - 1) / 64)}
                              onChange={(e) =>
                                change({ decoration: 1 + ((s.decoration - 1) % 64) + 64 * +e.target.value })
                              }
                            >
                              {[
                                'Putih',
                                'Merah',
                                'Biru',
                                'Ungu',
                                'Pudina',
                                'Emas',
                                'Merah jambu',
                                'Hijau',
                                'Krim',
                                'Nilam',
                              ].map((x, i) => (
                                <option key={x} value={i}>
                                  {x}
                                </option>
                              ))}
                            </select>
                          </label>
                        </>
                      )}
                      <label>
                        Warna
                        <input
                          type="color"
                          value={s.accent || '#ffffff'}
                          onChange={(e) => change({ accent: e.target.value })}
                        />
                      </label>
                      {(
                        [
                          ['motion', 'Animasi'],
                          ['glow', 'Cahaya'],
                          ['avatarRound', 'Avatar bulat'],
                          ['showPlayer', 'Pemain audio'],
                          ['caption', 'Lirik pada kad'],
                          ['coverRound', 'Kulit album bulat'],
                          ['typeName', 'Nama ditaip'],
                          ['reactive', 'Denyut audio'],
                        ] as const
                      ).map(([k, v]) => (
                        <label key={k} className="ph-switch">
                          <input
                            type="checkbox"
                            checked={s[k]}
                            onChange={(e) => change({ [k]: e.target.checked })}
                          />
                          {v}
                        </label>
                      ))}
                      <button className="ph-action" onClick={start}>
                        <Play /> Main semula intro
                      </button>
                    </div>
                  )}
                  {panel === 3 && (
                    <div className="ph-compare">
                      <p>
                        Bandingkan kad dengan rakaman telefon secara bertindih. Video kekal pada peranti
                        ini.
                      </p>
                      <label className="ph-action">
                        <Film size={17} /> Pilih rakaman
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) attach(URL.createObjectURL(file));
                          }}
                        />
                      </label>
                      {video && (
                        <>
                          <div>
                            <button
                              onClick={() => {
                                const v = clip.current;
                                if (v)
                                  v.paused
                                    ? v.play().catch(() => notify('Format tidak disokong'))
                                    : v.pause();
                              }}
                            >
                              Main / Jeda
                            </button>
                            <button onClick={() => attach('')}>Buang video</button>
                          </div>
                          <label>
                            Posisi video
                            <input
                              type="range"
                              min={0}
                              max={1000}
                              defaultValue={0}
                              onChange={(e) => {
                                const v = clip.current;
                                if (v && isFinite(v.duration))
                                  v.currentTime = (v.duration * +e.target.value) / 1000;
                              }}
                            />
                          </label>
                          <label>
                            Kelegapan · {opacity}%
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={opacity}
                              onChange={(e) => mix(+e.target.value)}
                            />
                          </label>
                          <label>
                            Zum · {scale}%
                            <input
                              type="range"
                              min={60}
                              max={180}
                              value={scale}
                              onChange={(e) => zoom(+e.target.value)}
                            />
                          </label>
                          <label>
                            Kedudukan menegak
                            <input
                              type="range"
                              min={-55}
                              max={55}
                              value={y}
                              onChange={(e) => shift(+e.target.value)}
                            />
                          </label>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </aside>
            )}
            <nav>
              {tabs.map(([title, Icon], i) => (
                <button key={i} aria-pressed={i === panel} onClick={() => open(i)}>
                  <Icon />
                  {title}
                </button>
              ))}
              <button onClick={start}>
                <RotateCcw />
                Intro
              </button>
              <button
                onClick={() => {
                  show(-1);
                  hide(true);
                }}
              >
                <EyeOff />
                Sembunyi
              </button>
            </nav>
          </div>
        </>
      ) : (
        <button className="ph-show" onClick={() => hide(false)} aria-label="Papar kawalan">
          <Maximize2 />
        </button>
      )}
    </main>
  );
}
