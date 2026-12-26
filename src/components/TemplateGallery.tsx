import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CirclePlus,
  Clock,
  Copy,
  Crown,
  Ellipsis,
  Eye,
  Github,
  Heart,
  Layers,
  MessageCircle,
  Music,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  WandSparkles,
  X,
} from 'lucide-react';
import {
  applyLook,
  catalogue,
  customTemplate,
  readSharedTemplate,
  templateUrl,
  type Look,
  type Template,
} from '../data/gallery';
import { composition } from '../data/compositions';
import { normalizeTag, previewData } from '../phone/looks';
import { SYNTH_TRACKS, THEMES } from '../data/themes';
import type { Language, ProfileDoc } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { ServiceMark } from '../story/ServiceMark';
import { ProfileView } from './ProfileView';
import '../styles/gallery.css';

type Library = {
  favorites: string[];
  likes: string[];
  recent: string[];
  uses: Record<string, number>;
  owned: Template[];
};

function loadLibrary(key: string): Library {
  const empty: Library = { favorites: [], likes: [], recent: [], uses: {}, owned: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (
      saved &&
      ['favorites', 'likes', 'recent', 'owned'].every((k) => Array.isArray(saved[k])) &&
      saved.uses
    ) {
      return { ...saved, owned: saved.owned.map((t: Template) => customTemplate(t.name, t.style, t.id)) };
    }
  } catch {
    /* Private browsing or unreadable data. */
  }
  return empty;
}

function portrait(t: Template) {
  return t.portrait ? (
    <img className="tg-avatar" src={t.portrait} alt="" />
  ) : (
    <span className="tg-avatar" data-art={t.style.sceneId || 'none'} aria-hidden="true" />
  );
}

function trackFor(t: Template) {
  const scene = t.style.sceneId;
  return SYNTH_TRACKS[scene && scene !== 'none' ? composition(scene, t.style.design || '').track : 0];
}

// The miniature is a single preview target, without nested controls or network requests.
function Thumbnail({ item, playing }: { item: Template; playing: boolean }) {
  const scene = item.style.sceneId;
  const recipe = scene && scene !== 'none' ? composition(scene, item.style.design || '') : null;
  const wide = recipe?.layout === 'paired';
  return (
    <span
      className="tg-image"
      aria-hidden="true"
      data-strip={recipe?.strip}
      data-composition={recipe?.layout}
      data-art={scene}
      data-fx={item.style.bgEffect}
      data-filter={item.style.overlayEffect}
      style={
        item.cover ? { backgroundImage: 'url(' + item.cover + ')', backgroundSize: 'cover' } : undefined
      }
    >
      <span className="tg-shade" />
      <span className="tg-motes" />
      <span
        className="tg-stack"
        style={{ '--tg-radius': item.style.borderRadius / 10 + 'cqw' } as React.CSSProperties}
      >
        <span className="tg-panel">
          <span className="tg-stripe" />
          <span className="tg-person">
            {portrait(item)}
            <span>
              <b>{item.author}</b>
              <small>{item.name}</small>
            </span>
          </span>
          {recipe?.layout !== 'banner' && recipe?.layout !== 'minimal' && (
            <span className="tg-mini-icons">
              <Github />
              <ServiceMark platform="discord" />
              <ServiceMark platform="spotify" />
              {scene === 'maple' && <ServiceMark platform="x" />}
            </span>
          )}
          {wide && (
            <span className="tg-badges">
              <span>
                <ServiceMark platform={scene === 'sky' ? 'roblox' : 'tiktok'} />
                <span>
                  Not Found<small>This account is unavailable</small>
                </span>
              </span>
              <span>
                <ServiceMark platform={scene === 'sky' ? 'roblox' : 'spotify'} />
                <span>
                  Not Found<small>This account is unavailable</small>
                </span>
              </span>
            </span>
          )}
          <span className="tg-mini-foot">
            <Eye /> 0 <ThumbsUp />
            <ThumbsDown />
          </span>
        </span>
        <span className="tg-mini-audio">
          {portrait(item)}
          <span>
            {trackFor(item).title}
            <small>rip.audio</small>
            <span className="tg-seek">
              {playing ? <Pause /> : <Play />}
              <i />
            </span>
          </span>
        </span>
      </span>
    </span>
  );
}

type GalleryProps = {
  draft: ProfileDoc;
  lang: Language;
  account: string;
  apply: (look: Look) => void;
  navigate: (path: string) => void;
  changeLanguage: () => void;
};
type Panel = 'menu' | 'preview' | 'create' | 'actions' | 'share' | 'delete';
export function TemplateGallery({ draft, lang, account, apply, navigate, changeLanguage }: GalleryProps) {
  const ms = lang === 'ms';
  const key = 'rip.library.v1.' + account;
  const [library, setLibrary] = useState(() => loadLibrary(key));
  const [tab, setTab] = useState('public');
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState('new');
  const [tier, setTier] = useState('All');
  const [playing, setPlaying] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(readSharedTemplate);
  const [panel, setPanel] = useState<Panel | null>(selected ? 'preview' : null);
  const [title, setTitle] = useState('');
  const [copied, setCopied] = useState(false);
  const [original, setOriginal] = useState(false);
  const [mine, tryMine] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const sample = selected && catalogue.includes(selected) ? previewData(selected) : null;
  const owned = library.owned.some((t) => t.id === selected?.id);
  const tabs = [
    ['public', ms ? 'Awam' : 'Public', Layers],
    ['favorites', ms ? 'Kegemaran' : 'Favorite', Star],
    ['recent', ms ? 'Terakhir' : 'Last Used', Eye],
    ['owned', ms ? 'Milik saya' : 'Owned', Heart],
  ] as const;

  useEffect(() => {
    const old = document.title;
    document.title = 'Templates · Rip';
    return () => {
      audioEngine.stop();
      document.title = old;
    };
  }, []);
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }
  }, [panel]);

  function save(patch: Partial<Library>) {
    const next = { ...library, ...patch };
    setLibrary(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setError(
        ms
          ? 'Storan penuh. Perubahan hanya untuk sesi ini.'
          : 'Storage unavailable. Changes are session-only.'
      );
    }
  }
  function toggle(field: 'favorites' | 'likes', id: string) {
    const list = library[field];
    save({ [field]: list.includes(id) ? list.filter((x) => x !== id) : [id, ...list] });
  }
  useEffect(() => {
    const update = () => {
      const shared = readSharedTemplate();
      if (shared) open('preview', shared);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  function silence() {
    audioEngine.stop();
    setPlaying('');
  }
  function play(item: Template) {
    silence();
    if (playing !== item.id) {
      audioEngine.play(trackFor(item).id);
      setPlaying(item.id);
    }
  }
  function open(next: Panel, t?: Template) {
    silence();
    setSelected(t);
    setPanel(next);
    setOriginal(false);
    tryMine(false);
    setCopied(false);
    if (next === 'create') setTitle(t ? t.name.slice(0, 32) + ' Remix' : '');
  }
  function close() {
    dialog.current?.close();
    setPanel(null);
    setSelected(undefined);
    if (location.hash || location.search) history.replaceState({}, '', location.pathname);
  }
  function switchTab(next: string) {
    silence();
    setTab(next);
    setQuery('');
    setTier('All');
    setOrder('new');
  }
  function useItem(t: Template) {
    const target = t.id === 'shared' ? customTemplate(t.name, t.style, crypto.randomUUID()) : t;
    save({
      owned: target !== t ? [target, ...library.owned] : library.owned,
      recent: [target.id, ...library.recent.filter((id) => id !== target.id)],
      uses: { ...library.uses, [target.id]: (library.uses[target.id] || 0) + 1 },
    });
    close();
    apply(target.style);
  }
  const uses = (t: Template) => t.uses + (library.uses[t.id] || 0);
  const stars = (t: Template) => t.stars + Number(library.favorites.includes(t.id));
  const all = [...catalogue, ...library.owned];
  const list =
    tab === 'public'
      ? catalogue
      : tab === 'owned'
        ? library.owned
        : (tab === 'recent' ? library.recent : library.favorites).flatMap((id) =>
            all.filter((t) => t.id === id)
          );
  const visible = list.filter(
    (t) =>
      (tier === 'All' || tier === t.tier) &&
      [t.name, t.tags, '@' + t.author, t.style.bgEffect, t.style.themeId, t.style.layoutMode]
        .join(' ')
        .toLowerCase()
        .includes(normalizeTag(query))
  );
  if (order === 'used') visible.sort((a, b) => uses(b) - uses(a));
  if (order === 'stars') visible.sort((a, b) => stars(b) - stars(a));
  if (order === 'name') visible.sort((a, b) => a.name.localeCompare(b.name));
  const useLabel = ms ? 'Guna Templat' : 'Use Template';
  const createLabel = ms ? 'Cipta Templat' : 'Create Template';
  const sharedUrl = selected ? templateUrl(selected) : '';

  return (
    <div className="tg-page" lang={lang}>
      <section className="tg" aria-label="Templates">
        <header className="tg-header">
          <button
            className="tg-logo"
            aria-label="Dashboard menu"
            title="Dashboard"
            onClick={() => open('menu')}
          >
            <Layers />
          </button>
          <div>
            <h1>{ms ? 'Templat' : 'Templates'}</h1>
            <p>
              {ms
                ? 'Teroka, kongsi dan olah gaya profil. Guna mana-mana templat dengan satu klik.'
                : 'Browse, share, and remix profile looks. Apply any template in one click.'}
            </p>
          </div>
          <button className="tg-primary" onClick={() => open('create')}>
            <CirclePlus />
            {createLabel}
          </button>
        </header>
        <div className="tg-tabs" role="group" aria-label="Library">
          {tabs.map(([id, label, Icon]) => (
            <button key={id} aria-pressed={id === tab} onClick={() => switchTab(id)}>
              <Icon />
              {label}
              {id === 'public' && <small>{catalogue.length}</small>}
            </button>
          ))}
        </div>
        <div className="tg-tools">
          <label className="tg-search">
            <Search />
            <input
              type="search"
              aria-label="Search templates"
              placeholder={ms ? 'Cari templat...' : 'Search templates...'}
              value={query}
              onChange={(e) => {
                silence();
                setQuery(e.target.value);
              }}
            />
          </label>
          <label className="tg-sort">
            <SlidersHorizontal />
            <span>{ms ? 'Susun:' : 'Sort:'}</span>
            <select aria-label="Sort templates" value={order} onChange={(e) => setOrder(e.target.value)}>
              <option value="new">{ms ? 'Terbaru' : 'Newest'}</option>
              <option value="used">{ms ? 'Popular' : 'Most used'}</option>
              <option value="stars">{ms ? 'Bintang' : 'Top stars'}</option>
              <option value="name">A – Z</option>
            </select>
            <ChevronDown />
          </label>
          <div className="tg-tiers" role="group" aria-label="Tier">
            {['All', 'Free', 'Premium'].map((id, i) => (
              <button
                key={id}
                aria-pressed={tier === id}
                onClick={() => {
                  silence();
                  setTier(id);
                }}
              >
                {i === 2 && <Star />}
                {(ms ? ['Semua', 'Percuma', 'Pro'] : ['All', 'Free', 'Pro'])[i]}
              </button>
            ))}
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {!visible.length && (
          <div className="tg-empty">
            <Layers />
            {query || tier !== 'All'
              ? ms
                ? 'Tiada hasil carian'
                : 'No matching templates'
              : tab === 'favorites'
                ? ms
                  ? 'Tekan bintang pada templat kegemaran anda.'
                  : 'Star a template to save it here.'
                : tab === 'recent'
                  ? ms
                    ? 'Templat yang digunakan akan muncul di sini.'
                    : 'Templates you use will appear here.'
                  : ms
                    ? 'Cipta templat daripada draf Studio anda.'
                    : 'Create a template from your Studio draft.'}
            <button
              className="tg-action"
              onClick={() =>
                tab === 'owned' && !query && tier === 'All' ? open('create') : switchTab('public')
              }
            >
              {tab === 'owned' && !query && tier === 'All'
                ? createLabel
                : ms
                  ? 'Semua templat'
                  : 'Browse templates'}
            </button>
          </div>
        )}
        <div className="tg-grid">
          {visible.map((t) => {
            const fav = library.favorites.includes(t.id);
            const liked = library.likes.includes(t.id);
            return (
              <article key={t.id} className="tg-card">
                <div className="tg-preview">
                  <button
                    className="tg-open"
                    aria-label={'Preview ' + t.name}
                    onClick={() => open('preview', t)}
                  >
                    <Thumbnail item={t} playing={playing === t.id} />
                    <span className="tg-bubble">
                      <MessageCircle />
                    </span>
                  </button>
                  <button
                    className="tg-sound"
                    aria-label={'Audio ' + t.name}
                    aria-pressed={playing === t.id}
                    onClick={() => play(t)}
                  >
                    {playing === t.id ? <VolumeX /> : <Volume2 />}
                  </button>
                  <button
                    className="tg-star"
                    aria-label={'Favorite ' + t.name}
                    aria-pressed={fav}
                    onClick={() => toggle('favorites', t.id)}
                  >
                    <Star />
                  </button>
                </div>
                <div className="tg-info">
                  <div className="tg-byline">
                    {portrait(t)}
                    <div>
                      <h2>{t.name}</h2>
                      <p>{t.author === '—' ? '—' : '@' + t.author}</p>
                    </div>
                  </div>
                  <div className="tg-stats">
                    <span>
                      <Clock />
                      {uses(t)} {ms ? 'kali' : 'uses'}
                    </span>
                    <span className={t.tier === 'Premium' ? 'tg-gold' : ''}>
                      <Crown />
                      {ms && t.tier === 'Free' ? 'Percuma' : t.tier}
                    </span>
                    <button
                      aria-pressed={liked}
                      aria-label={'Like ' + t.name}
                      onClick={() => toggle('likes', t.id)}
                    >
                      <Heart />
                      {Number(liked)}
                    </button>
                    <button
                      aria-pressed={fav}
                      aria-label={'Star ' + t.name}
                      onClick={() => toggle('favorites', t.id)}
                    >
                      <Star />
                      {stars(t)}
                    </button>
                  </div>
                  <div className="tg-buttons">
                    <button className="tg-action" onClick={() => useItem(t)}>
                      <Star fill="currentColor" />
                      {useLabel}
                    </button>
                    <button
                      className="tg-action"
                      aria-label={'More ' + t.name}
                      onClick={() => open('actions', t)}
                    >
                      <Ellipsis />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <footer>
          <button onClick={() => navigate('/')}>
            <ArrowLeft /> Rip
          </button>
          <button onClick={() => navigate('/studio')}>Studio</button>
          <button onClick={changeLanguage}>{ms ? 'English' : 'Bahasa Melayu'}</button>
        </footer>
      </section>
      <dialog
        className="tg-modal"
        data-panel={panel}
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
        aria-label={selected?.name || 'Templates'}
      >
        <div className="tg-modal-content">
          <div className="tg-modal-head">
            <strong>{panel === 'create' ? createLabel : selected?.name || 'Rip'}</strong>
            <button aria-label="Close" onClick={close}>
              <X />
            </button>
          </div>
          {panel === 'menu' && (
            <>
              <button onClick={() => navigate('/')}>
                <ArrowLeft /> Rip
              </button>
              <button onClick={() => navigate('/studio')}>
                <SlidersHorizontal /> Studio
              </button>
              <button
                onClick={() => {
                  changeLanguage();
                  close();
                }}
              >
                {ms ? 'English' : 'Bahasa Melayu'}
              </button>
            </>
          )}
          {panel === 'preview' && selected && (
            <>
              <div className="tg-full">
                <ProfileView
                  key={String(mine) + String(original) + selected.id}
                  profile={
                    original
                      ? draft
                      : sample && !mine
                        ? { ...sample.profile, story: JSON.stringify(sample.story) }
                        : applyLook(draft, selected.style)
                  }
                  lang={lang}
                  currentUser={null}
                  previewMode
                  onNavigate={navigate}
                  onRequireSignIn={async () => null}
                  onToast={() => {}}
                />
              </div>
              <div className="tg-buttons">
                <button className="tg-action" onClick={() => setOriginal(!original)}>
                  {original ? (ms ? 'Templat' : 'Template') : ms ? 'Lihat asal' : 'Original'}
                </button>
                {sample && !original && (
                  <button className="tg-action" onClick={() => tryMine(!mine)}>
                    {mine ? (ms ? 'Contoh' : 'Sample') : ms ? 'Profil saya' : 'My profile'}
                  </button>
                )}
                <button className="tg-primary" onClick={() => useItem(selected)}>
                  {useLabel}
                </button>
              </div>
            </>
          )}
          {panel === 'actions' && selected && (
            <>
              <button
                onClick={() => {
                  open('preview', selected);
                  tryMine(true);
                }}
              >
                <Eye />
                {ms ? 'Cuba pada profil saya' : 'Try on my profile'}
              </button>
              <button onClick={() => open('create', selected)}>
                <WandSparkles />
                Remix
              </button>
              <button onClick={() => open('share', selected)}>
                <Copy />
                {ms ? 'Kongsi pautan' : 'Share link'}
              </button>
              {owned && (
                <button onClick={() => open('delete', selected)}>
                  <Trash2 />
                  {ms ? 'Padam' : 'Delete'}
                </button>
              )}
              {selected.cover && (
                <button onClick={() => navigate('/' + selected.id)}>/{selected.id}</button>
              )}
            </>
          )}
          {panel === 'delete' && selected && (
            <>
              <p>{ms ? 'Padam daripada koleksi peranti ini?' : 'Remove from this device?'}</p>
              <button
                className="tg-action"
                onClick={() => {
                  const keep = (id: string) => id !== selected.id;
                  save({
                    owned: library.owned.filter((t) => keep(t.id)),
                    recent: library.recent.filter(keep),
                    likes: library.likes.filter(keep),
                    favorites: library.favorites.filter(keep),
                  });
                  close();
                }}
              >
                {ms ? 'Sahkan padam' : 'Confirm delete'}
              </button>
            </>
          )}
          {panel === 'share' && (
            <>
              <p>
                {ms
                  ? 'Hanya nama templat dan gaya dikongsi.'
                  : 'Only the template name and visual settings are shared.'}
              </p>
              <input
                value={sharedUrl}
                readOnly
                aria-label="Template link"
                onFocus={(e) => e.target.select()}
              />
              <button
                className="tg-primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(sharedUrl);
                    setCopied(true);
                  } catch {
                    dialog.current?.querySelector('input')?.select();
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? (ms ? 'Disalin' : 'Copied') : ms ? 'Salin pautan' : 'Copy link'}
              </button>
            </>
          )}
          {panel === 'create' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim()) return;
                const item = customTemplate(title, selected?.style || draft, crypto.randomUUID());
                save({ owned: [item, ...library.owned] });
                switchTab('owned');
                close();
              }}
            >
              <p>
                {ms
                  ? 'Gaya sahaja disimpan pada peranti ini. Identiti, audio dan pautan kekal peribadi.'
                  : 'Save this look on this device. Your identity, audio and links stay private.'}
              </p>
              <label>
                {ms ? 'Nama templat' : 'Template name'}
                <input
                  required
                  maxLength={40}
                  value={title}
                  placeholder={ms ? 'Templat saya' : 'My template'}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <small>
                {THEMES.find((t) => t.id === (selected?.style || draft).themeId)?.name} ·{' '}
                {(selected?.style || draft).bgEffect}
              </small>
              <button className="tg-primary" disabled={!title.trim()}>
                {createLabel}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
