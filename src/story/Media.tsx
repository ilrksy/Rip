import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Music2,
  ExternalLink,
  Star,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SYNTH_TRACKS } from '../data/themes';
import { clock, parseItems, safeUrl, type Story, type Item } from './model';
import type { Listening } from '../utils/useDiscord';
import type { ProfileDoc } from '../types';

export function Cover({ item }: { item: Item }) {
  const [error, set] = useState('');
  const url = safeUrl(item.image);
  if (url && error !== url)
    return <img loading="lazy" className="rp-cover" src={url} alt="" onError={() => set(url)} />;
  if (item.tile == null)
    return (
      <span className="rp-cover rp-none">
        <Music2 />
      </span>
    );
  return (
    <span
      className="rp-cover rp-tile"
      style={{ backgroundPosition: ((item.tile % 4) * 100) / 3 + '% ' + (item.tile > 3 ? 100 : 0) + '%' }}
    />
  );
}
export function useRemote(service: string, q: string, page = 1) {
  const [state, set] = useState({ items: [] as Item[], message: '', more: false, key: '' });
  const key = [service, q, page].join('/');
  useEffect(() => {
    if (!q) return;
    const c = new AbortController();
    set({ key, message: 'Loading…', items: [], more: false });
    fetch('/api/media/' + service + '?page=' + page + '&q=' + encodeURIComponent(q), {
      signal: AbortSignal.any([c.signal, AbortSignal.timeout(11000)]),
    })
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            r.status === 503
              ? 'Service not configured'
              : r.status === 429
                ? 'Try again later'
                : 'Unavailable'
          );
        const { items, more } = await r.json();
        if (!c.signal.aborted) set({ items, more, message: items.length ? '' : 'No entries', key });
      })
      .catch((e) => {
        if (!c.signal.aborted) set({ items: [], message: e.message, more: false, key });
      });
    return () => c.abort();
  }, [service, q, page]);
  return q && state.key === key ? state : { items: [], more: false, message: '' };
}
export function Collection({
  items = [],
  service = '',
  query = '',
  poster = false,
}: {
  items?: Item[];
  service?: string;
  query?: string;
  poster?: boolean;
}) {
  const [page, change] = useState(0);
  useEffect(() => change(0), [query, service, items.length]);
  const remote = useRemote(service, query, Math.floor(page / 6) + 1);
  const list = query ? remote.items : items;
  const start = (query ? page % 6 : page) * 4;
  const visible = list.slice(start, start + 4);
  return (
    <div className="rp-collection">
      {remote.message && <p role="status">{remote.message}</p>}
      {!query && !list.length && <p>—</p>}
      <div className={'rp-tiles ' + (poster ? 'rp-posters' : '')} key={page}>
        {visible.map((item, i) => {
          const url = safeUrl(item.url);
          const content = (
            <>
              <Cover item={item} />
              {item.score && (
                <span className="rp-rating">
                  <Star size={12} />
                  {item.score}
                </span>
              )}
              <b>{item.title}</b>
              <small>{item.detail}</small>
            </>
          );
          return url ? (
            <a key={i} href={url} target="_blank" rel="noreferrer">
              {content}
            </a>
          ) : (
            <div key={i}>{content}</div>
          );
        })}
      </div>
      {(page > 0 || list.length > 4 || remote.more) && (
        <div className="rp-pages">
          <button aria-label="Previous page" disabled={page === 0} onClick={() => change(page - 1)}>
            <ChevronLeft />
          </button>
          <span>
            {page + 1} {!query && ' / ' + Math.ceil(list.length / 4)}
          </span>
          <button
            aria-label="Next page"
            disabled={!remote.more && start + 4 >= list.length}
            onClick={() => change(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}
export const embedded = (raw: string) => {
  const url = safeUrl(raw);
  if (!url.startsWith('https://')) return '';
  const u = new URL(url),
    part = u.pathname.split('/').filter(Boolean);
  if (u.hostname === 'open.spotify.com') {
    const m = u.pathname.match(/^\/(?:intl-\w+\/)?(track|playlist|album)\/(\w+)/);
    return m ? 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] : '';
  }
  if (u.hostname === 'music.apple.com') return 'https://embed.music.apple.com' + u.pathname + u.search;
  if (['www.youtube.com', 'youtube.com', 'youtu.be'].includes(u.hostname)) {
    const id = u.hostname === 'youtu.be' ? part[0] : u.searchParams.get('v');
    if (id && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id;
  }
  if (u.hostname === 'soundcloud.com')
    return 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(url);
  return '';
};
export function Playlist({ url }: { url: string }) {
  const [open, set] = useState('');
  const src = embedded(url);
  if (!src) return null;
  return open === src ? (
    <iframe
      title="Playlist"
      src={src}
      loading="lazy"
      referrerPolicy="no-referrer"
      allow="encrypted-media; fullscreen"
    />
  ) : (
    <button className="rp-out" onClick={() => set(src)}>
      <Music2 />
      Open player · {new URL(src).hostname}
      <ExternalLink size={16} />
    </button>
  );
}
const rainLines =
  '[00:00] Streetlights, one by one\n[00:04] A paper moon above the station\n[00:08] A little rain on the last train\n[00:12] I draw a window in the steam\n[00:16] The rooftops drift away\n[00:21] Blue between the buildings\n[00:25] One more turn before the morning\n[00:30] We take the long way home\n[00:35] Until the windows fill with light';
// Original captions for the four instrumental demos. Do not carry them into user tracks.
const demoLines: Record<string, string> = {
  midnight_rain: rainLines,
  kyoto_rhodes: `[00:02.00] I left the screen door open
[00:06.00] Let the evening in
[00:10.00] A bicycle rolls over stone
[00:14.00] The bell rings twice
[00:18.00] You leave a light on
[00:22.00] In the quiet of the hall
[00:26.00] I remember my way home`,
  terminal_pulse: `[00:02] Last bus, empty seats
[00:05] A red light on the glass
[00:08] Two stops until the river
[00:11] Three more till the sea
[00:14] Count the lights with me
[00:17] Watch the city turn
[00:20] One last bridge to cross
[00:23] Before the morning`,
  obsidian_drone: `[00:02] We crossed the inlet barefoot
[00:08] Water up to our knees
[00:14] A hundred tiny mirrors
[00:20] In the pools beneath our feet
[00:26] Somewhere out of sight
[00:32] A boat returns to shore
[00:38] We sit without a word
[00:44] And wait for the tide`,
};

type AudioRef = React.RefObject<HTMLAudioElement | null>;

function cues(text: string) {
  // LRC offsets are milliseconds. A positive offset advances the words.
  const offset = Number(text.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1] || 0) / 1000;
  const stamp = /\[(\d+):(\d{1,2}(?:[.:]\d+)?)\]/g;
  return text
    .split('\n')
    .flatMap((line) => {
      const words = line.replace(stamp, '').trim();
      return [...line.matchAll(stamp)].map((m) => ({
        t: +m[1] * 60 + Number(m[2].replace(':', '.')) - offset,
        words,
      }));
    })
    .sort((a, b) => a.t - b.t);
}

export function Lyrics({
  text,
  time = 0,
  align,
  inline = false,
  audio,
}: {
  text: string;
  time?: number;
  align: string;
  inline?: boolean;
  audio?: AudioRef;
}) {
  const box = useRef<HTMLDivElement>(null);
  const data = React.useMemo(() => cues(text), [text]);
  const current = (seconds: number) => {
    let low = 0,
      high = data.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (data[mid].t <= seconds) low = mid + 1;
      else high = mid;
    }
    return low - 1;
  };
  const [line, setLine] = useState(-1);
  const active = audio ? line : current(time);
  useEffect(() => {
    const el = audio?.current;
    if (!el || !data.length) return;
    let timer = 0;
    // Re-read the audio clock at each cue. A stall, rate change or seek can't move lyrics ahead.
    const sync = () => {
      clearTimeout(timer);
      const n = current(el.currentTime);
      setLine(n);
      if (!el.paused && el.playbackRate > 0 && data[n + 1])
        timer = window.setTimeout(
          sync,
          Math.max(25, (1000 * (data[n + 1].t - el.currentTime)) / el.playbackRate)
        );
    };
    const events = [
      'timeupdate',
      'seeked',
      'seeking',
      'playing',
      'pause',
      'ratechange',
      'loadedmetadata',
      'emptied',
    ];
    events.forEach((event) => el.addEventListener(event, sync));
    sync();
    return () => {
      clearTimeout(timer);
      events.forEach((event) => el.removeEventListener(event, sync));
    };
  }, [audio, data]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const node = el.children[Math.max(0, active)] as HTMLElement | undefined;
    const sync = () => {
      el.scrollTop = node ? node.offsetTop + node.clientHeight / 2 - el.clientHeight / 2 : 0;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [active, data]);
  if (!data.length) return null;
  if (inline)
    return (
      <div className="rp-caption">
        <span key={active}>{data[active]?.words || '♫'}</span>
      </div>
    );
  return (
    <div ref={box} className="rp-lyrics" style={{ textAlign: align === 'left' ? 'left' : 'center' }}>
      {data.map(({ t, words }, i) => (
        <p key={i} className={active === i ? 'rp-active' : Math.abs(i - active) === 1 ? 'rp-adjacent' : ''}>
          {audio ? (
            <button
              type="button"
              aria-current={active === i ? 'true' : undefined}
              onClick={() => {
                const el = audio.current;
                if (el && Number.isFinite(el.duration))
                  el.currentTime = Math.max(0, Math.min(el.duration, t));
              }}
            >
              {words || '♫'}
            </button>
          ) : (
            words || '♫'
          )}
        </p>
      ))}
    </div>
  );
}

export function NowPlaying({ spot, now, s }: { spot: Listening; now: number; s: Story }) {
  const [result, set] = useState({ id: '', text: '' });
  const { start, end } = spot.timestamps;
  const key = spot.track_id + start;
  useEffect(() => {
    const c = new AbortController();
    if (s.player === 'lyrics')
      fetch(
        '/api/media/lyrics?q=' +
          encodeURIComponent(
            [spot.song, spot.artist.split(';')[0], spot.album, (end - start) / 1000].join('|')
          ),
        { signal: c.signal }
      )
        .then((r) => r.json())
        .then((r) => {
          if (!c.signal.aborted) set({ id: key, text: r.syncedLyrics || '' });
        })
        .catch(() => {});
    return () => c.abort();
  }, [key, s.player]);
  if (now >= end) return null;
  return (
    <div>
      <div className="rp-tileline">
        <Cover item={{ title: spot.song, image: spot.album_art_url }} />
        <div>
          <small>Spotify · Live</small>
          <b>
            {spot.song} · {spot.artist}
          </b>
          <progress value={Math.max(0, now - start)} max={end - start} />
        </div>
      </div>
      {s.player === 'lyrics' && result.id === key && (
        <Lyrics text={result.text} time={(now - start) / 1000} align={s.align} />
      )}
    </div>
  );
}
// Rounded durations of the bundled Rip loops, before metadata arrives.
const lengths: Record<string, number> = {
  midnight_rain: 38,
  obsidian_drone: 50,
  kyoto_rhodes: 31,
  terminal_pulse: 26,
};
// Keep the scrubber local so playback never re-renders a profile or decoration grid on each tick.
function Timeline({ audio, duration, estimate }: { audio: AudioRef; duration: number; estimate: number }) {
  const [pos, seek] = useState(0);
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    let timer = 0;
    function sync() {
      clearTimeout(timer);
      if (!el) return;
      seek(el.currentTime);
      if (!el.paused && !document.hidden) timer = window.setTimeout(sync, 80);
    }
    const events = ['playing', 'pause', 'seeking', 'seeked', 'emptied', 'ended', 'timeupdate'];
    events.forEach((event) => el.addEventListener(event, sync));
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      clearTimeout(timer);
      events.forEach((event) => el.removeEventListener(event, sync));
      document.removeEventListener('visibilitychange', sync);
    };
  }, [audio]);
  return (
    <div className="rp-time">
      <span>{clock(pos)}</span>
      <input
        disabled={!duration}
        aria-label="Seek"
        aria-valuetext={clock(pos)}
        style={{ '--played': Math.min(100, (pos / (duration || 1)) * 100) + '%' } as React.CSSProperties}
        type="range"
        min="0"
        max={duration || 1}
        step=".01"
        value={pos}
        onChange={(e) => {
          if (audio.current) audio.current.currentTime = +e.target.value;
          seek(+e.target.value);
        }}
      />
      <span>{clock(duration || estimate)}</span>
    </div>
  );
}

export function usePlayer(p: ProfileDoc, s: Story, autoStart: boolean, initialVolume?: number) {
  const audio = useRef<HTMLAudioElement>(null);
  const lastVolume = useRef(0.34);
  const [playing, play] = useState(false),
    [blocked, deny] = useState(false),
    [volume, vol] = useState(initialVolume ?? 0.34),
    [duration, dur] = useState(0),
    [index, select] = useState(0),
    [error, fail] = useState(false);
  const tracks: Item[] = parseItems(s.audioList).filter((i) => i.url);
  if (safeUrl(p.audioUrl))
    tracks.unshift({ title: p.audioTitle || 'Audio', detail: p.audioArtist, url: p.audioUrl, tile: 2 });
  const own = tracks.length;
  if (!own) {
    const i = Math.max(
      0,
      SYNTH_TRACKS.findIndex((t) => t.id === p.audioTrackId)
    );
    for (let n = 0; n < SYNTH_TRACKS.length; n++) {
      const t = SYNTH_TRACKS[(n + i) % SYNTH_TRACKS.length];
      tracks.push({
        title: t.title,
        detail: t.artist,
        tile: (n + i) % SYNTH_TRACKS.length,
        url: '/assets/' + t.id + '.mp3',
      });
    }
  }
  const item = tracks[index % tracks.length];
  const trackSignature = tracks.map((item) => item.url).join('|');
  useEffect(() => {
    const el = audio.current;
    if (el && el.hasAttribute('src')) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    select(0);

    dur(0);
    fail(false);
    play(false);
    return () => {
      el?.pause();
    };
  }, [trackSignature]);
  function start(next = index) {
    const el = audio.current;
    if (!el) return;
    deny(false);
    const n = (next + tracks.length) % tracks.length;
    const src = tracks[n].url!;
    if (el.getAttribute('src') !== src) {
      el.src = src;

      dur(0);
    }
    select(n);
    fail(false);
    el.volume = volume;
    el.play().catch((e) => {
      if (el.getAttribute('src') !== src) return;
      if (e.name === 'NotAllowedError') deny(true);
      else if (e.name !== 'AbortError') fail(true);
    });
  }
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);
  useEffect(() => {
    const el = audio.current;
    if (!autoStart) {
      el?.pause();
      return;
    }
    if (el && !el.hasAttribute('src')) start(0);
  }, [autoStart, trackSignature]);
  useEffect(() => {
    const story = audio.current?.closest<HTMLElement>('.rp-story');
    if (!story || !blocked || !autoStart) return;
    const retry = (event: Event) => {
      if (!event.isTrusted || (event.target as Element).closest('.rp-ctrl, .rp-lyrics, .rp-time')) return;
      if (audio.current?.paused) start();
    };
    story.addEventListener('click', retry);
    return () => story.removeEventListener('click', retry);
  }, [autoStart, blocked, index, volume]);
  const node = (
    <audio
      ref={audio}
      preload="none"
      onPlay={() => {
        deny(false);
        play(true);
      }}
      onPause={() => play(false)}
      onError={() => fail(true)}

      onLoadedMetadata={(e) =>
        dur(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)
      }

      onEnded={() => start(index + 1)}
    />
  );
  const toggle = () => (playing ? audio.current?.pause() : start());
  const volumeControl = (
    <div className="rp-volume">
      <button
        aria-label="Mute"
        aria-pressed={!volume}
        onClick={() => {
          if (volume) lastVolume.current = volume;
          vol(volume ? 0 : lastVolume.current);
        }}
      >
        {volume ? <Volume2 /> : <VolumeX />}
      </button>
      <input
        aria-label="Volume"
        style={{ '--played': volume * 100 + '%' } as React.CSSProperties}
        type="range"
        min="0"
        max="1"
        step=".01"
        value={volume}
        onChange={(e) => {
          const value = +e.target.value;
          if (value) lastVolume.current = value;
          vol(value);
        }}
      />
    </div>
  );
  const summary = (
    <div className="rp-track">
      <Cover item={item} />
      <div>
        <b key={item.url} title={item.title}>
          {item.title}
          {playing && (
            <i aria-hidden className="rp-meter">
              <i />
              <i />
              <i />
            </i>
          )}
        </b>
        <small>{item.detail}</small>
      </div>
      <div className="rp-ctrl">
        <button aria-label="Previous track" onClick={() => start(index - 1)}>
          <SkipBack />
        </button>
        <button className="rp-play" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button aria-label="Next track" onClick={() => start(index + 1)}>
          <SkipForward />
        </button>
      </div>
    </div>
  );
  const demoId = own ? '' : item.url!.split('/').pop()!.split('.')[0];
  const panel = (
    <div className={s.coverRound ? 'rp-deck rp-round' : 'rp-deck'}>
      {summary}
      <Timeline key={item.url} audio={audio} duration={duration} estimate={lengths[demoId] || 0} />
      {error && <p role="status">Audio unavailable</p>}
    </div>
  );
  const sheets = s.lyrics.split(/^\s*\[track:(\d+)\]\s*$/gim);
  let lrc = index === 0 ? sheets[0] : '';
  for (let i = 1; i < sheets.length; i += 2) if (Number(sheets[i]) === index + 1) lrc = sheets[i + 1];
  if (!own && !lrc.trim()) lrc = demoLines[demoId] || '';
  return {
    node,
    wash: (
      <div aria-hidden className="rp-audio-wash">
        <Cover item={item} />
      </div>
    ),
    volumeControl,
    panel,
    start,
    playing,
    caption:
      s.player === 'lyrics' && lrc ? (
        <Lyrics key={item.url} inline text={lrc} audio={audio} align="center" />
      ) : null,
    lyrics:
      s.player === 'lyrics' && lrc ? (
        <Lyrics key={item.url} text={lrc} audio={audio} align={s.align} />
      ) : null,
  };
}
