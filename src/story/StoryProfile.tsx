import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Flame,
  Code2,
  Sparkles,
  Bug,
  GitPullRequest,
  ArrowDown,
  ArrowUpRight,
  Award,
  BadgeCheck,
  ChevronDown,
  Copy,
  Crown,
  Eye,
  Gamepad2,
  Github,
  Globe,
  Headphones,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Music2,
  Shield,
  Star,
  ThumbsDown,
  ThumbsUp,
  X,
  Clock3,
  House,
} from 'lucide-react';
import type { ProfileDoc, ProfileLink } from '../types';
import { composition } from '../data/compositions';
import { ServiceMark } from './ServiceMark';
import '../styles/compositions.css';
import { BADGE_CATALOG } from '../data/themes';
import { AmbientCanvas } from '../components/AmbientCanvas';
import { TiltCard } from '../components/TiltCard';
import { TypewriterBio } from '../components/TypewriterBio';
import type { useDiscord } from '../utils/useDiscord';
import { Art, frameSpace } from './Collectibles';
import { TypingName, WalletIcon, DiscordRibbon } from './Details';
import { Background, Decoration, ParticleStyle, useReduced } from './Visuals';
import { Collection, Cover, NowPlaying, Playlist, usePlayer, useRemote } from './Media';
import {
  sectionNames,
  sections,
  presets,
  clock,
  lines,
  parseItems,
  sampleAnime,
  sampleMusic,
  safeUrl,
  type Story,
  type Skin,
  type Section,
  type Item,
} from './model';

function ZoneClock({ zone, now }: { zone: string; now: number }) {
  if (!zone) return null;
  try {
    const format = (timeZone?: string) =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }).format(now);
    const offset = (timeZone?: string) =>
      new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
        .formatToParts(now)
        .find((p) => p.type === 'timeZoneName')!.value;
    const minutes = (value: string) => {
      const [h, m] = value.slice(4).split(':').map(Number);
      return ((h || 0) * 60 + (m || 0)) * (value[3] === '-' ? -1 : 1);
    };
    const diff = (minutes(offset(zone)) - minutes(offset())) / 60;
    return (
      <div className="rp-zone">
        <Clock3 size={15} />
        {format(zone)} · {zone.split('/').at(-1)?.replaceAll('_', ' ')} · {diff > 0 ? '+' : ''}
        {diff}h
      </div>
    );
  } catch {
    return null;
  }
}
interface Props {
  customStyle: React.CSSProperties;
  profile: ProfileDoc;
  story: Story;
  entered: boolean;
  previewMode: boolean;
  playback?: { running: boolean; volume: number };
  lang: string;
  discord: ReturnType<typeof useDiscord>;
  kudos: number;
  starred: boolean;
  onNavigate: (path: string) => void;
  onToast: (t: string) => void;
  enter: () => void;
  handleKudos: () => void;
  handleLinkClick: (link: ProfileLink) => void;
  comments: React.ReactNode;
}
export function StoryProfile({
  customStyle,
  profile: p,
  story: s,
  entered,
  enter,
  previewMode: preview,
  playback,
  discord,
  kudos,
  starred,
  onNavigate,
  onToast,
  handleKudos,
  handleLinkClick,
  comments,
  lang,
}: Props) {
  const ms = lang === 'ms';
  const scene = p.sceneId && p.sceneId !== 'none' ? p.sceneId : '';
  const recipe = scene ? composition(scene, s.design) : null;
  const demo = p.ownerId === 'system_showcase';
  const rez = demo && p.handle === 'rez' && s.skin === 'mono';
  const sky = demo && p.handle === 'fe4r' && s.skin === 'stars';
  const badges = rez
    ? ['ranking', 'og_founder', 'plus_member', 'pro_verified', 'early_supporter', 'sponsor', 'developer']
    : sky
      ? ['pro_verified']
      : p.badges || [];
  const [playerOpen, openPlayer] = useState(false);
  const [coin, explain] = useState('');
  const less = useReduced() || !s.motion;
  const sound = p.audioEnabled || (demo && !preview);
  const player = usePlayer(p, s, sound && entered && (playback?.running ?? !preview), playback?.volume);
  const [now, tick] = useState(Date.now);
  const [active, activate] = useState(0);
  const [copied, copy] = useState(false);
  const [votes, vote] = useState(0),
    [voted, votedSet] = useState(false);
  const [thumb, like] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (commentsOpen) modal.current?.showModal();
  }, [commentsOpen]);
  const skin = s.skin as Skin;
  const [title, fx, tint] = presets[skin];
  const data = discord.presence;
  const id = data?.username || '';
  const external = entered && !preview;
  const sampleWidgets = demo && recipe?.layout === 'paired' && !s.widgetArt && !discord.connected;
  const hasDiscord = p.discordPresence?.enabled || (demo && p.handle === 'rez');
  const games = useRemote('valorant', external && s.riot ? s.region + '#' + s.riot : '');
  const roblox = useRemote('roblox', external ? s.roblox : '');
  const rank = games.items[0],
    gameUrl = safeUrl(rank?.url || s.tracker);
  const parts = sections(s).filter((k) => sound || k !== 'audio');
  const nav = [ms ? 'Profil' : 'Profile', ...parts.map((x) => sectionNames[x])];
  const goto = (i: number) => {
    const box = area.current,
      el = box?.children[i] as HTMLElement;
    if (el && box) box.scrollTo({ top: el.offsetTop, behavior: less ? 'instant' : 'smooth' });
  };
  useEffect(() => {
    if (!entered) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [entered]);
  useEffect(() => {
    if (!external) return;
    const c = new AbortController();
    fetch('/api/profiles/' + p.handle + '/dislike', { signal: c.signal })
      .then((r) => r.json())
      .then((d) => vote(d.count || 0))
      .catch(() => {});
    return () => c.abort();
  }, [external, p.handle]);
  useEffect(() => {
    const box = area.current;
    if (!box || !entered) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('rp-seen');
            activate(Array.from(box.children).indexOf(e.target));
          }
        });
      },
      { root: box, rootMargin: '-35% 0px -35% 0px' }
    );
    Array.from(box.children).forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, [entered, s.sections, s.layout, sound]);
  useEffect(() => {
    const url = safeUrl(s.font);
    if (!url || !entered) return;
    const font = new FontFace('RipCustom', 'url("' + url + '")');
    let live = true;
    font
      .load()
      .then((f) => {
        if (live) document.fonts.add(f);
      })
      .catch(() => {});
    return () => {
      live = false;
      document.fonts.delete(font);
    };
  }, [s.font, entered]);
  const enterPage = () => {
    enter();
    if (sound) player.start();
    requestAnimationFrame(() => head.current?.focus({ preventScroll: true }));
  };
  const avatar =
    (s.discordAvatar && data?.avatar) ||
    (rez ? '/assets/mono-portrait.png' : sky ? '/assets/sky-portrait.png' : p.avatarUrl);
  const displayName = sky ? '2tired' : p.displayName;
  const motion = s.cardMotion === 'default' ? p.tiltEnabled : s.cardMotion !== 'still';
  const cursor =
    s.mouse === 'default'
      ? p.cursorEffect
      : s.mouse === 'comet' || s.mouse === 'diamond' || s.mouse === 'heart'
        ? 'sparkles'
        : s.mouse === 'ring' || s.mouse === 'trail' || s.mouse === 'crosshair'
          ? s.mouse
          : 'none';
  const useOverlayPlayer = !s.showPlayer;
  const introText =
    s.intro === 'minimal'
      ? 'Click to enter'
      : demo && p.handle === 'kuro'
        ? 'Click to enter'
        : p.enterScreenText || 'Click to enter';
  const info = s.bio || p.tagline || p.bio || p.handle;

  const discordName = data?.name || (!/^\d+$/.test(id) && id) || p.displayName;
  const message =
    discord.requested && !discord.connected
      ? 'Offline · Discord'
      : s.activities
        ? [data?.activity, data?.details].filter(Boolean).join(' · ') || 'Currently doing nothing'
        : data?.status;
  const tone = s.accent || tint;
  const font = { inter: 'Inter', jetbrains: 'monospace', space: 'system-ui', serif: 'Georgia' }[
    p.fontFamily
  ];
  const spot = data?.spotify;
  const anime = parseItems(s.anime),
    movies = parseItems(s.movies),
    gallery = parseItems(s.gallery),
    favorites = parseItems(s.favorites);
  const heading = (k: Section) =>
    k === 'gallery' && p.handle === 'fe4r'
      ? 'Cat gallery'
      : k === 'music'
        ? 'On repeat'
        : k === 'audio'
          ? 'Audio Player'
          : sectionNames[k];
  const card = (item: Item, i: number) => (
    <a
      key={i}
      className="rp-tileline"
      href={safeUrl(item.url) || undefined}
      target="_blank"
      rel="noreferrer"
    >
      <Cover item={item} />
      <div>
        <b>{item.title}</b>
        <small>{item.detail}</small>
      </div>
      {safeUrl(item.url) && <ArrowUpRight />}
    </a>
  );
  function content(k: Section) {
    switch (k) {
      case 'about':
        return (
          <>
            <p>{p.bio}</p>
            <div className="rp-pills">
              {p.skills?.map((skill, i) => (
                <span key={i}>{skill}</span>
              ))}
            </div>
            <ZoneClock zone={s.zone} now={now} />
          </>
        );
      case 'projects':
        return (
          <>
            {parseItems(s.projects, 25).map(card)}
            {!s.projects &&
              p.pinnedRepos?.map((v, i) => card({ title: v.name, detail: v.description, url: v.url }, i))}
          </>
        );
      case 'text':
        return <p style={{ whiteSpace: 'pre-wrap' }}>{s.text}</p>;
      case 'faq':
        return lines(s.faq).map((l, i) => {
          const [q, a] = l.split('|');
          return (
            <details key={i}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          );
        });
      case 'gallery':
        if (sky && !gallery.length)
          return (
            <div className="rp-cat">
              {less || parts[active - 1] !== 'gallery' ? (
                <img src="/assets/templates/miso.webp" alt="Miso" />
              ) : (
                <video
                  aria-label="Miso"
                  muted
                  autoPlay
                  playsInline
                  loop
                  poster="/assets/templates/miso.webp"
                  src="/assets/templates/miso.mp4"
                />
              )}
            </div>
          );
        return (
          <Collection
            items={
              gallery.length || !demo
                ? gallery
                : ['Miso', 'Yuki', 'Toast', 'Moon'].map((title, i) => ({ title, tile: 4 + i }))
            }
          />
        );
      case 'audio':
        return (
          <>
            <div className="rp-audio-body">
              {player.wash}
              {player.panel}
              {player.lyrics}
            </div>
            <Playlist url={s.playlist} />
          </>
        );
      case 'games':
        return (
          <>
            {parseItems(s.games).map(card)}
            {games.items.map(card)}
            {roblox.items.map(card)}
            {!rank && s.rank && card({ title: 'Valorant', detail: s.rank, url: s.tracker }, -1)}
            {games.message || roblox.message}
          </>
        );
      case 'anime':
        return (
          <Collection
            poster
            service="anime"
            query={external ? s.anilist : ''}
            items={anime.length || !demo ? anime : sampleAnime}
          />
        );
      case 'movies':
        return (
          <>
            <Collection
              poster
              service={s.tmdb ? 'movies' : 'trakt'}
              query={external ? s.tmdb || s.trakt : ''}
              items={
                movies.length || !demo
                  ? movies
                  : sampleAnime.slice(1, 5).map((m, i) => ({
                      ...m,
                      title: ['North', 'Sakura', 'Midnight', 'Tides'][i],
                      detail: 'Film · ' + (2025 - i),
                    }))
              }
            />
            {s.tmdb && (
              <small>This product uses the TMDB API but is not endorsed or certified by TMDB.</small>
            )}
          </>
        );
      case 'music':
        return (
          <>
            {(favorites.length > 0 || !s.lastfm) && (
              <Collection items={favorites.length || !demo ? favorites : sampleMusic} />
            )}{' '}
            {s.lastfm && external && (
              <>
                <h3>Last.fm</h3>
                <Collection service="lastfm" query={s.lastfm} />
              </>
            )}{' '}
            {!parts.includes('audio') && <Playlist url={s.playlist} />}
          </>
        );
      case 'comments':
        return comments;
    }
  }
  return (
    <div
      className={
        'rp-story ' +
        (preview ? 'rp-embedded ' : '') +
        (s.glow ? 'rp-glow ' : '') +
        (less ? 'rp-less ' : '') +
        (s.reactive && player.playing ? 'rp-reactive' : '')
      }
      data-skin={skin}
      data-picture={scene}
      data-design={s.design}
      data-composition={recipe?.layout}
      data-strip={recipe?.strip}
      data-playing={player.playing}
      data-layer={p.overlayEffect}
      data-username={p.usernameEffect}
      data-layout={s.layout}
      data-frame={s.frameStyle}
      data-icons={s.iconStyle}
      data-reveal={s.reveal}
      data-mouse={s.mouse}
      data-filter={s.filter}
      data-intro={s.intro}
      data-card={s.cardMotion}
      data-portrait={!!s.avatarArt}
      data-open={entered}
      style={
        {
          ...customStyle,
          '--rp-tint': tone,
          '--rp-radius': p.borderRadius + 'px',
          '--rp-blur': p.cardBlur + 'px',
          '--rp-wall-blur': s.backgroundBlur + 'px',
          '--rp-edge-alpha': s.edgeAlpha + '%',
          '--rp-edge-weight': s.edgeAlpha / 100,
          '--rp-opacity': p.cardOpacity / 100,
          '--rp-font':
            (s.font ? 'RipCustom, ' : '') + (demo && !scene ? 'Rip Inter' : font) + ',sans-serif',
          cursor: entered && safeUrl(s.pointer) ? 'url("' + safeUrl(s.pointer) + '"),auto' : undefined,
        } as React.CSSProperties
      }
    >
      <Background s={s} active={entered} less={less} scene={!!scene} />
      {!less && (
        <AmbientCanvas
          effect={scene ? p.bgEffect : demo || skin === 'mono' || skin === 'stars' ? fx : p.bgEffect}
          cursorEffect="none"
          accentHex={tone}
        />
      )}
      {!less && s.fx > 0 && <ParticleStyle id={s.fx} />}
      {entered && !less && cursor !== 'none' && (
        <div className="rp-trail" aria-hidden>
          <AmbientCanvas
            effect="none"
            cursorEffect={cursor}
            accentHex={tone}
            trailShape={
              s.mouse === 'heart' || s.mouse === 'diamond' || s.mouse === 'comet' ? s.mouse : undefined
            }
          />
        </div>
      )}
      {player.node}
      {!entered && (
        <button autoFocus className="rp-enter" aria-label={introText} onClick={enterPage}>
          <span>
            {s.intro === 'eyes' ? (
              <span className="rp-eyes" aria-hidden>
                •⩊•
              </span>
            ) : (
              introText
            )}
          </span>
          <small>
            {sound ? '♫  ·  ' + (ms ? 'Masuk dengan audio' : 'Enter with sound') : '@' + p.handle}
          </small>
        </button>
      )}
      <div className="rp-ui" inert={!entered}>
        <div className="rp-tools">
          {!preview && !['mono', 'stars'].includes(skin) && (
            <button aria-label="Home" onClick={() => onNavigate('/')}>
              <House />
            </button>
          )}
          {sound && player.volumeControl}
          {sound && useOverlayPlayer && (
            <button
              className="rp-expand"
              aria-label="Audio controls"
              aria-expanded={playerOpen}
              onClick={() => openPlayer(!playerOpen)}
            >
              <ChevronDown size={15} />
            </button>
          )}
        </div>
        <button
          className="rp-comment"
          aria-label="Comments"
          onClick={() => {
            setCommentsOpen(true);
          }}
        >
          <MessageCircle />
        </button>
        <nav className="rp-dots" aria-label="Sections">
          {nav.map((v, i) => (
            <button
              key={i}
              aria-label={v}
              aria-current={active === i ? 'step' : undefined}
              onClick={() => goto(i)}
            >
              <i />
              <span>{v}</span>
            </button>
          ))}
        </nav>
        <div className="rp-scroll" ref={area}>
          <section className="rp-section rp-first">
            <div className={scene ? 'rp-group scene-stack' : 'rp-group'} style={frameSpace(s.frameArt)}>
              {skin === 'storm' && (
                <div className="rp-huge">{p.handle === '777' ? '777' : p.displayName}</div>
              )}
              <TiltCard
                className="rp-panel rp-main"
                enabled={!less && !!motion}
                maxTilt={s.cardMotion === 'hologram' ? 8 : 3}
              >
                {s.frameArt && (
                  <Art slot="frameArt" id={s.frameArt} paused={less || !entered || !s.frameMotion} />
                )}
                {entered && s.profileArt && (
                  <span className="rp-film">
                    <Art slot="profileArt" id={s.profileArt} paused={less} />
                  </span>
                )}
                {demo && !scene && <small className="rp-demo-tag">Demo</small>}
                {recipe && recipe.strip !== 'none' && <span className="rp-banner" aria-hidden />}
                <div className="rp-person">
                  <div className={'rp-avatar ' + (s.avatarRound ? 'round' : '')}>
                    <img
                      onError={(e) => {
                        if (e.currentTarget.dataset.failed) return;
                        e.currentTarget.dataset.failed = 'yes';
                        e.currentTarget.src = '/assets/avatar-ilrksy.jpg';
                      }}
                      src={
                        entered || avatar?.startsWith('/') || avatar?.startsWith('data:')
                          ? avatar
                          : undefined
                      }
                      alt=""
                    />
                    {s.avatarArt ? (
                      <Art slot="avatarArt" id={s.avatarArt} paused={less || !entered} />
                    ) : data?.decoration && s.discordAvatar && !less ? (
                      <img className="rp-decoration" src={data.decoration} alt="" />
                    ) : (
                      <Decoration value={s.decoration} />
                    )}
                  </div>
                  <div className="rp-identity">
                    <div className="rp-name">
                      {s.nameArt && <Art slot="nameArt" id={s.nameArt} paused={less || !entered} />}
                      <h1 ref={head} tabIndex={-1} aria-label={displayName}>
                        {s.typeName && entered && !less ? <TypingName name={displayName} /> : displayName}
                      </h1>
                      <div className="rp-badges">
                        {Array.from(new Set(badges)).map((id, i) => {
                          const meta = BADGE_CATALOG[id];
                          if (!meta) return null;
                          const Icon =
                            (
                              {
                                verified: BadgeCheck,
                                crown: Crown,
                                shield: Shield,
                                heart: Heart,
                                award: Star,
                                code: rez ? Flame : Code2,
                                bug: Bug,
                                git: GitPullRequest,
                                sparkles: Sparkles,
                              } as Record<string, typeof Star>
                            )[meta.icon] || Award;
                          const name = ms ? meta.labelMs : meta.labelEn;
                          return (
                            <span
                              tabIndex={0}
                              role="img"
                              key={i}
                              aria-label={name}
                              data-hint={name}
                              style={{ color: s.badgeMono ? 'inherit' : meta.color }}
                            >
                              <Icon size={16} />
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <div className="rp-bio">
                      {less || sky || !entered || (scene && !info.includes('|') && !s.typeName) ? (
                        info.split('|')[0]
                      ) : (
                        <TypewriterBio lines={info.split('|').map((v) => v.trim())} />
                      )}
                    </div>
                  </div>
                </div>
                <ZoneClock zone={s.zone} now={now} />
                <div className="rp-socials">
                  {rez &&
                    ['SOL', 'BTC', 'ETH', 'LTC'].map((symbol, i) => (
                      <button
                        key={symbol}
                        aria-pressed={coin === symbol}
                        title={symbol}
                        aria-label={symbol}
                        onClick={() => explain(symbol === coin ? '' : symbol)}
                      >
                        <WalletIcon coin={symbol} />
                        {coin === symbol && (
                          <small className="rp-coin-info">
                            {['Solana', 'Bitcoin', 'Ethereum', 'Litecoin'][i]} · Demo
                          </small>
                        )}
                      </button>
                    ))}
                  {!rez &&
                    !sky &&
                    p.links
                      ?.filter((l) => safeUrl(l.url))
                      .map((l, i) => {
                        return (
                          <a
                            key={i}
                            style={{ '--i': i } as React.CSSProperties}
                            title={l.label}
                            aria-label={l.label}
                            href={l.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => handleLinkClick(l)}
                          >
                            <ServiceMark platform={l.platform} />
                          </a>
                        );
                      })}
                  {s.wallet && (
                    <button
                      aria-label="Copy address"
                      title={copied ? 'Copied' : s.wallet}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(s.wallet);
                          copy(true);
                          setTimeout(() => copy(false), 2000);
                        } catch {
                          onToast(s.wallet);
                        }
                      }}
                    >
                      {copied ? '✓' : <Copy />}
                    </button>
                  )}
                </div>
                {copied && <div role="status">Copied</div>}
                <div className="rp-widgets">
                  {sampleWidgets &&
                    (scene === 'sky' ? ['roblox', 'roblox'] : ['tiktok', 'spotify']).map((platform, i) => (
                      <div key={i} className="rp-tileline rp-demo-service">
                        <ServiceMark platform={platform} />
                        <div>
                          <b>Not Found</b>
                          <small>{ms ? 'Akaun tidak tersedia' : 'This account is unavailable'}</small>
                        </div>
                      </div>
                    ))}
                  {!sampleWidgets && hasDiscord && (
                    <div className="rp-tileline rp-online">
                      <div className="rp-mini">
                        <img src={entered ? data?.avatar || avatar : undefined} alt="" />
                        {s.widgetArt ? (
                          <Art slot="widgetArt" id={s.widgetArt} paused={less || !entered} />
                        ) : (
                          !less &&
                          entered &&
                          data?.decoration && (
                            <img className="rp-art rp-avatar-art" src={data.decoration} alt="" />
                          )
                        )}
                        <i
                          data-state={discord.connected || !discord.requested ? data?.status : 'offline'}
                        />
                      </div>
                      <div>
                        <b>
                          {rez ? (
                            <span className="rp-swipe">
                              {discordName} <DiscordRibbon />
                            </span>
                          ) : (
                            discordName
                          )}
                        </b>
                        <small>
                          {message} {data?.since && s.activities && clock((now - data.since) / 1000)}
                        </small>
                      </div>
                      <span className="rp-service">
                        <MessagesSquare size={14} />
                        Discord
                      </span>
                    </div>
                  )}
                  {!sampleWidgets && (rank || s.rank || games.message) && (
                    <a
                      href={gameUrl || undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="rp-tileline rp-game"
                    >
                      <div className="rp-emblem">
                        <Gamepad2 />
                      </div>
                      <span className="rp-service">Valorant</span>
                      <div>
                        <b>{rank?.title || (rez ? 'rez#RIP' : 'Valorant')}</b>
                        <small>{rank?.detail || s.rank || games.message}</small>
                      </div>
                      {gameUrl && (
                        <span className="rp-visit">
                          View Profile <ArrowUpRight size={10} />
                        </span>
                      )}
                    </a>
                  )}
                  {safeUrl(s.invite) && (
                    <a className="rp-tileline" href={s.invite} target="_blank" rel="noreferrer">
                      <MessagesSquare />
                      <b>Join Server</b>
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                </div>
                {s.spotify && spot && <NowPlaying spot={spot} now={now} s={s} />}
                <div className="rp-meta">
                  <span>
                    <Eye />
                    {(p.views || 0).toLocaleString('en')}
                  </span>
                  {p.location && !sky && (
                    <span>
                      <MapPin />
                      {p.location}
                    </span>
                  )}
                  <div />
                  <button
                    aria-label="Like"
                    aria-pressed={starred || thumb}
                    onClick={() => {
                      if (preview) like(!thumb);
                      else handleKudos();
                    }}
                  >
                    <ThumbsUp />
                    {kudos + Number(thumb)}
                  </button>
                  <button
                    aria-label="Dislike"
                    aria-pressed={voted}
                    onClick={async () => {
                      if (voted) return;
                      if (preview) {
                        vote(votes + 1);
                        votedSet(true);
                        return;
                      }
                      try {
                        const r = await fetch('/api/profiles/' + p.handle + '/dislike', { method: 'POST' });
                        if (!r.ok) throw Error();
                        vote((await r.json()).count);
                        votedSet(true);
                      } catch {
                        onToast('Unable to send vote');
                      }
                    }}
                  >
                    <ThumbsDown />
                    {votes}
                  </button>
                </div>
              </TiltCard>
              {sound && (!useOverlayPlayer || playerOpen) && (
                <div
                  className={'rp-panel rp-mini-player' + (useOverlayPlayer ? ' rp-floating-player' : '')}
                >
                  {player.panel}
                  {s.caption && player.caption}
                </div>
              )}
              {parts.length > 0 && (
                <button className="rp-more" onClick={() => goto(1)}>
                  {skin === 'mono' ? (
                    <>
                      {ms ? 'Skrol untuk lagi' : 'Scroll for more'}
                      <ArrowDown size={15} />
                    </>
                  ) : (
                    <>
                      {heading(parts[0])}
                      <ChevronDown size={15} />
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
          {parts.map((k, i) => (
            <section key={k} className="rp-section" data-part={k} aria-label={sectionNames[k]}>
              <div className="rp-panel rp-content">
                <header>
                  <div>
                    <small>
                      {String(i + 1).padStart(2, '0')} &nbsp; / &nbsp; @{p.handle} {demo && ' · Demo'}
                    </small>
                    <h2>{heading(k)}</h2>
                  </div>
                  <button aria-label="Back to profile" onClick={() => goto(0)}>
                    <House />
                  </button>
                </header>
                {entered && content(k)}
              </div>
            </section>
          ))}
        </div>
      </div>
      {commentsOpen && (
        <dialog className="rp-modal rp-panel" ref={modal} onClose={() => setCommentsOpen(false)}>
          <header>
            <h2>{ms ? 'Komen' : 'Comments'}</h2>
            <button aria-label="Close" onClick={() => modal.current?.close()}>
              <X />
            </button>
          </header>
          {commentsOpen && comments}
        </dialog>
      )}
    </div>
  );
}
