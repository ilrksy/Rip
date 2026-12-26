import {StoryProfile} from '../story/StoryProfile';
import {readStory} from '../story/model';
import { useDiscord } from '../utils/useDiscord';
import { Instagram, Twitter, Linkedin, Twitch } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bug,
  Building2,
  CheckCircle2,
  Code2,
  Crown,
  Disc3,
  ExternalLink,
  Eye,
  GitBranch,
  GitFork,
  Github,
  Globe,
  Heart,
  Home,
  Link2,
  MapPin,
  MessageSquare,
  Music,
  Pause,
  Pencil,
  Play,
  Send,
  Share2,
  Shield,
  SkipForward,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { GuestbookEntry, Language, ProfileDoc, ProfileLink } from '../types';
import { BADGE_CATALOG, SYNTH_TRACKS, THEMES } from '../data/themes';
import { AvatarFrame } from './AvatarFrame';
import { AmbientCanvas } from './AmbientCanvas';
import { ContributionGraph } from './ContributionGraph';
import { ShareModal } from './ShareModal';
import { TiltCard } from './TiltCard';
import { TypewriterBio } from './TypewriterBio';
import { audioEngine } from '../utils/audioEngine';
import { db, handleFirestoreError, OperationType } from '../firebase';

interface ProfileViewProps {
  profile: ProfileDoc;
  initialGuestbook?: GuestbookEntry[];
  lang: Language;
  currentUser: User | null;
  previewMode?: boolean;
  previewIntro?: boolean;
  onNavigate: (path: string) => void;
  onRequireSignIn: () => Promise<User | null>;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

function renderPlatformIcon(platform: string, size = 18) {
  switch (platform) {
    case 'github':
      return <Github size={size} />;
    case 'youtube':
      return <Youtube size={size} />;
    case 'spotify':
      return <Music size={size} />;
    case 'telegram': return <Send size={size}/>;
    case 'x': return <Twitter size={size}/>;
    case 'twitch': return <Twitch size={size}/>;
    case 'linkedin': return <Linkedin size={size}/>;
    case 'instagram': return <Instagram size={size}/>;
    case 'tiktok': return <Music size={size}/>;
    case 'discord':
      return <MessageSquare size={size} />;
    case 'website':
      return <Globe size={size} />;
    default:
      return <Link2 size={size} />;
  }
}

function renderBadgeIcon(icon: string, color: string) {
  const props = { size: 14, style: { color, filter: `drop-shadow(0 0 6px ${color})` } };
  switch (icon) {
    case 'crown':
      return <Crown {...props} />;
    case 'verified':
      return <CheckCircle2 {...props} />;
    case 'code':
      return <Code2 {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'bug':
      return <Bug {...props} />;
    case 'git':
      return <GitBranch {...props} />;
    default:
      return <Shield {...props} />;
  }
}

function sanitizeHref(url: string): string {
  const trimmed = String(url || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return 'https://rip.ilrksy.com';
}

function formatClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function renderSimpleMarkdown(md: string) {
  const lines = String(md || '').split('\n');
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let listItems: string[] = [];

  const flushList = (key: string) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={key}>
          {listItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      flushList(`fl-${idx}`);
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push(
          <pre key={`code-${idx}`} className="readme-code">
            {codeLines.join('\n')}
          </pre>
        );
      }
      return;
    }
    if (inCode) {
      codeLines.push(line);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(`fl-${idx}`);
      blocks.push(<h3 key={`h-${idx}`}>{line.slice(4)}</h3>);
    } else if (line.trim().startsWith('- ')) {
      listItems.push(line.trim().slice(2));
    } else if (line.trim()) {
      flushList(`fl-${idx}`);
      blocks.push(
        <p key={`p-${idx}`} style={{ margin: '0 0 8px' }}>
          {line}
        </p>
      );
    }
  });
  flushList('fl-end');
  return blocks;
}

const emptyNotes:GuestbookEntry[]=[];
export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  initialGuestbook = emptyNotes,
  lang,
  currentUser,
  previewMode = false,
  previewIntro = false,
  onNavigate,
  onRequireSignIn,
  onToast,
}) => {
  const story=readStory(profile,previewMode);
  const skipIntro=!profile.enterScreenEnabled || (previewMode && !(previewIntro && story.enabled));
  const [entered, setEntered] = useState(skipIntro);
  const [alias,setAlias]=useState('');
  const discord=useDiscord(profile.discordPresence, entered&&!previewMode);
  const {presence, connected, requested}=discord;
  const [veilLeaving, setVeilLeaving] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [trackIndex, setTrackIndex] = useState(() => {
    const idx = SYNTH_TRACKS.findIndex((t) => t.id === profile.audioTrackId);
    return idx >= 0 ? idx : 0;
  });
  const [audioProgress, setAudioProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [kudos, setKudos] = useState(profile.kudos || 0);
  const [starred, setStarred] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'github' | 'links' | 'guestbook'>('github');
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>(initialGuestbook);
  const [gbMessage, setGbMessage] = useState('');
  const [gbSubmitting, setGbSubmitting] = useState(false);

  useEffect(() => {
    setKudos(profile.kudos || 0);
  }, [profile.kudos, profile.handle]);

  useEffect(() => {
    setEntered(skipIntro);
    setVeilLeaving(false);
  }, [profile.handle, skipIntro]);

  useEffect(() => {
    const idx = SYNTH_TRACKS.findIndex((t) => t.id === profile.audioTrackId);
    if (idx >= 0) setTrackIndex(idx);
  }, [profile.audioTrackId]);

  // Signature .rip animated browser tab title typewriter
  useEffect(() => {
    if (previewMode || !profile.animatedTitle) return;
    const base = `${profile.displayName || profile.handle} — rip.ilrksy.com`;
    let pos = 1;
    let forward = true;
    const prevTitle = document.title;
    const timer = window.setInterval(() => {
      document.title = `@${base.slice(0, pos)}`;
      if (forward) {
        pos += 1;
        if (pos > base.length) {
          forward = false;
          pos = base.length;
        }
      } else {
        pos -= 1;
        if (pos <= 1) {
          forward = true;
          pos = 1;
        }
      }
    }, 240);
    return () => {
      window.clearInterval(timer);
      document.title = prevTitle;
    };
  }, [previewMode, profile.animatedTitle, profile.displayName, profile.handle]);

  useEffect(()=>setGuestbook(initialGuestbook),[profile.handle,initialGuestbook]);

  // Elapsed activity and media progress for the classic player
  useEffect(() => {
    if(story.enabled||!entered)return;
    const t = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (isPlaying) {
        setAudioProgress(audioEngine.progress());
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPlaying,story.enabled,entered]);

  useEffect(() => {
    return () => {
      audioEngine.stop();
    };
  }, [profile.handle,story.enabled]);

  // Real-time Firestore listener for profile guestbook subcollection
  useEffect(() => {
    if (!entered || previewMode || !profile.handle) return;
    const q = query(
      collection(db, 'profiles', profile.handle, 'guestbook'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: GuestbookEntry[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          const rawTs = data.createdAt as { toDate?: () => Date } | string | undefined;
          const createdAt =
            rawTs && typeof rawTs === 'object' && typeof rawTs.toDate === 'function'
              ? rawTs.toDate().toISOString()
              : String(rawTs || new Date().toISOString());
          return {
            id: d.id,
            handle: String(data.handle || profile.handle),
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || ''),
            authorAvatar: String(data.authorAvatar || ''),
            message: String(data.message || ''),
            createdAt,
          };
        });
        setGuestbook(rows);
      },
      () => {
        // fallback already loaded from /api/profiles/:handle
      }
    );
    return () => unsub();
  }, [profile.handle, previewMode,entered]);

  const themeMeta = useMemo(
    () => THEMES.find((th) => th.id === profile.themeId) || THEMES[0],
    [profile.themeId]
  );

  const safeCustomStyle = useMemo(() => {
    const vars: Record<string, string> = {
      '--card-alpha': String(Math.max(0.4, Math.min(1, (profile.cardOpacity ?? 78) / 100))),
      '--card-blur': `${Math.max(0, Math.min(24, profile.cardBlur ?? 18))}px`,
      '--card-radius': `${Math.max(4, Math.min(28, profile.borderRadius ?? 20))}px`,
    };
    const raw = String(profile.customCss || '');
    const regex = /(--[a-zA-Z0-9-]+)\s*:\s*([^;{}<>]+);/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(raw)) !== null) {
      const prop = m[1].trim();
      const val = m[2].trim();
      if (!/url\s*\(|expression|javascript:/i.test(val)) {
        vars[prop] = val;
      }
    }
    return vars as React.CSSProperties;
  }, [profile.cardOpacity, profile.cardBlur, profile.borderRadius, profile.customCss]);

  const activeTrack = SYNTH_TRACKS[trackIndex % SYNTH_TRACKS.length] || SYNTH_TRACKS[0];

  const toggleAudio = () => {
    if (isPlaying) {
      audioEngine.stop();
      setIsPlaying(false);
    } else {
      audioEngine.setVolume(volume);
      audioEngine.play(activeTrack.id, profile.audioUrl);
      setIsPlaying(true);
    }
  };

  const nextTrack = () => {
    const next = (trackIndex + 1) % SYNTH_TRACKS.length;
    setTrackIndex(next);
    setAudioProgress(0);
    if (isPlaying) {
      audioEngine.play(SYNTH_TRACKS[next].id);
    }
  };

  const handleEnterVeil = () => {
    if (veilLeaving) return;
    setVeilLeaving(true);
    if (profile.audioEnabled && !isPlaying) {
      audioEngine.setVolume(volume);
      audioEngine.play(activeTrack.id, profile.audioUrl);
      setIsPlaying(true);
    }
    window.setTimeout(() => {
      setEntered(true);
      setVeilLeaving(false);
    }, 520);
  };

  const handleKudos = async () => {
    if (previewMode || starred) return;
    setStarred(true);
    setKudos((c) => c + 1);
    try {
      const resp = await fetch(`/api/profiles/${encodeURIComponent(profile.handle)}/kudos`, {
        method: 'POST',
      });
      if (!resp.ok) throw Error();
      const data = await resp.json();
      if (typeof data.kudos === 'number') setKudos(data.kudos);
      onToast(
        lang === 'ms' ? `Bintang dihantar kepada @${profile.handle}!` : `Starred @${profile.handle}!`,
        'success'
      );
    } catch {
      setKudos(v=>Math.max(0,v-1)); setStarred(false);onToast("Unable to send vote","error");
    }
  };

  const handleLinkClick = (link: ProfileLink) => {
    if (!previewMode) {
      fetch(`/api/profiles/${encodeURIComponent(profile.handle)}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkId: link.id }),
      }).catch(() => {});
    }
  };

  const handleGuestbookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) return;
    const trimmed = gbMessage.trim();
    if (!trimmed) return;
    if (trimmed.length > 240) {
      onToast(lang === 'ms' ? 'Mesej maksimum 240 aksara.' : 'Message max 240 characters.', 'error');
      return;
    }

    let activeUser = currentUser;
    if (!activeUser) {
      activeUser = await onRequireSignIn();
      if (!activeUser) return;
    }

    setGbSubmitting(true);
    try {
      const token = await activeUser.getIdToken();
      const result=await fetch('/api/profiles/'+profile.handle+'/comments',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({alias,message:trimmed})});
      if(!result.ok){onToast(result.status===429?'Wait before posting again.':'Unable to post this note.','error');return}
      setGbMessage('');
      onToast(lang === 'ms' ? 'Nota buku pelawat berjaya dihantar!' : 'Guestbook note posted!', 'success');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `profiles/${profile.handle}/guestbook`);
      } catch (wrapped) {
        onToast(wrapped instanceof Error ? wrapped.message : 'Gagal menghantar nota.', 'error');
      }
    } finally {
      setGbSubmitting(false);
    }
  };

  const handleDeleteGuestbook = async (entryId: string) => {
    if (previewMode || !currentUser) return;
    try {
      await deleteDoc(doc(db, 'profiles', profile.handle, 'guestbook', entryId));
      onToast(lang === 'ms' ? 'Nota dipadam.' : 'Note removed.', 'info');
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `profiles/${profile.handle}/guestbook/${entryId}`
        );
      } catch {
        onToast(lang === 'ms' ? 'Tidak dibenarkan memadam nota ini.' : 'Unable to delete note.', 'error');
      }
    }
  };

  const fontClass = `font-${profile.fontFamily || 'inter'}`;
  const nameFx = profile.usernameEffect || 'none';
  const nameFxClass = nameFx !== 'none' ? `fx-${nameFx}` : '';
  const isOwner = Boolean(currentUser && profile.ownerId === currentUser.uid);
  const tiltOn = profile.tiltEnabled !== false && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = profile.sceneId && profile.sceneId !== 'none' ? profile.sceneId : undefined;
  const uidLabel = `#${String(profile.uidNumber || 104).padStart(4, '0')}`;

  const bioLines = useMemo(() => {
    const arr: string[] = [];
    if (profile.tagline) arr.push(profile.tagline);
    if (profile.statusText) arr.push(`${profile.statusEmoji || '✦'} ${profile.statusText}`);
    if (profile.location) arr.push(`${profile.location} · rip.ilrksy.com/${profile.handle}`);
    return arr.length > 0 ? arr : [`rip.ilrksy.com/${profile.handle}`];
  }, [profile.tagline, profile.statusText, profile.statusEmoji, profile.location, profile.handle]);

  const renderDisplayName = () => (
    <div className="username-sparkle-wrap">
      <h1 className={`profile-display-name ${nameFxClass}`}>{profile.displayName || profile.handle}</h1>
      {nameFx === 'sparkle' && (
        <>
          <span className="sparkle-mote m1" aria-hidden="true">✦</span>
          <span className="sparkle-mote m2" aria-hidden="true">✧</span>
          <span className="sparkle-mote m3" aria-hidden="true">✦</span>
          <span className="sparkle-mote m4" aria-hidden="true">✧</span>
        </>
      )}
    </div>
  );

  const renderBadgeCapsule = () =>
    profile.badges && profile.badges.length > 0 ? (
      <div className="badge-capsule" aria-label="Profile badges">
        {profile.badges.map((bid) => {
          const b = BADGE_CATALOG[bid];
          if (!b) return null;
          return (
            <span
              key={bid}
              className="badge-glyph"
              data-tip={lang === 'ms' ? b.labelMs : b.labelEn}
            >
              {renderBadgeIcon(b.icon, b.color)}
            </span>
          );
        })}
      </div>
    ) : null;

  const renderDiscordWidget = () =>
    presence?.enabled ? (
      <div className="discord-widget">
        <div className="discord-mini-av">
          <img
            src={profile.avatarUrl || '/assets/avatar-rez.jpg'}
            alt={presence.username || profile.handle}
          />
          <span
            className={`presence-dot ${presence.status || 'online'}`}
            style={{
              position: 'absolute',
              right: -2,
              bottom: -2,
              border: '2.5px solid var(--bg-surface)',
            }}
          />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <strong style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
              {presence.activity || 'Visual Studio Code'}
            </strong>
            <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--emerald)' }}>
              {connected ? '● Discord' : requested ? 'Manual' : formatClock(elapsedSec) + ' elapsed'}
            </span>
          </div>
          <div
            style={{
              fontSize: '0.76rem',
              color: 'var(--text-secondary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              marginTop: 2,
            }}
          >
            {presence.details || presence.username}
          </div>
        </div>
      </div>
    ) : null;

  const renderAudioWidget = () =>
    profile.audioEnabled ? (
      <div className="audio-widget">
        <div className="audio-top-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div className={`audio-disc ${isPlaying ? 'spinning' : ''}`}>
              <Disc3 size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {trackIndex === SYNTH_TRACKS.findIndex((t) => t.id === profile.audioTrackId) && profile.audioTitle
                  ? profile.audioTitle
                  : activeTrack.title}
              </div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                {trackIndex === SYNTH_TRACKS.findIndex((t) => t.id === profile.audioTrackId) && profile.audioArtist
                  ? profile.audioArtist
                  : activeTrack.artist}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className={`eq-bars ${isPlaying ? 'playing' : ''}`} style={{ marginRight: 4 }}>
              <span />
              <span />
              <span />
              <span />
            </div>
            <button
              className="btn btn-icon btn-primary"
              style={{ width: 32, height: 32 }}
              onClick={toggleAudio}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              className="btn btn-icon"
              style={{ width: 30, height: 30 }}
              onClick={nextTrack}
              title="Next track"
              aria-label="Next track"
            >
              <SkipForward size={13} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="audio-progress-track" style={{ flex: 1 }}>
            <div className="audio-progress-fill" style={{ width: `${audioProgress}%` }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {volume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                audioEngine.setVolume(v);
              }}
              style={{ width: 62 }}
              aria-label="Volume"
            />
          </div>
        </div>
      </div>
    ) : null;

  const renderSocialDock = () =>
    profile.links && profile.links.length > 0 ? (
      <div className="social-dock">
        {profile.links.map((link) => (
          <a
            key={link.id}
            href={sanitizeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="social-orb" aria-label={link.label}
            data-label={link.label}
            onClick={() => handleLinkClick(link)}
          >
            {renderPlatformIcon(link.platform, 18)}
          </a>
        ))}
      </div>
    ) : null;

  const renderLinksCards = () =>
    profile.links && profile.links.length > 0 ? (
      <div className="links-grid">
        {profile.links.map((link) => (
          <a
            key={link.id}
            href={sanitizeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="link-tile"
            onClick={() => handleLinkClick(link)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ color: 'var(--accent-glow)', display: 'grid', placeItems: 'center' }}>
                {renderPlatformIcon(link.platform, 16)}
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="link-tile-title">{link.label}</div>
                {link.sublabel && <div className="link-tile-sub">{link.sublabel}</div>}
              </div>
            </div>
            <ExternalLink size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          </a>
        ))}
      </div>
    ) : null;

  const renderReposCards = () =>
    profile.pinnedRepos && profile.pinnedRepos.length > 0 ? (
      <div className="repos-grid">
        {profile.pinnedRepos.map((repo, i) => (
          <a
            key={`${repo.name}-${i}`}
            href={sanitizeHref(repo.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="repo-card"
          >
            <div className="repo-name">
              <Code2 size={13} />
              <span>{repo.name}</span>
            </div>
            <p className="repo-desc">{repo.description}</p>
            <div className="repo-meta">
              <span>
                <span className="lang-dot" style={{ background: repo.languageColor || '#58a6ff' }} />
                {repo.language}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Star size={11} /> {repo.stars}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <GitFork size={11} /> {repo.forks}
              </span>
            </div>
          </a>
        ))}
      </div>
    ) : null;

  const renderGuestbookBlock = () => (
    <div style={{ width: '100%' }}>
      {!previewMode && (
        <><input className="input" style={{marginBottom:8}} aria-label="Public nickname" placeholder={lang==='ms'?'Nama samaran awam (Guest)':'Public nickname (Guest)'} maxLength={32} value={alias} onChange={e=>setAlias(e.target.value)}/>
        <form onSubmit={handleGuestbookSubmit} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            maxLength={240}
            value={gbMessage}
            onChange={(e) => setGbMessage(e.target.value)}
            placeholder={
              lang === 'ms'
                ? `Tinggalkan nota untuk @${profile.handle}...`
                : `Leave a note for @${profile.handle}...`
            }
          />
          <button className="btn btn-primary btn-sm" type="submit" disabled={gbSubmitting}>
            <Send size={13} />
          </button>
        </form></>
      )}
      <div className="guestbook-list">
        {guestbook.length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
            {lang === 'ms'
              ? 'Belum ada nota lagi. Jadilah yang pertama menulis!'
              : 'No notes yet. Be the first to sign this guestbook!'}
          </div>
        ) : (
          guestbook.slice(0, 6).map((entry) => (
            <div key={entry.id} className="guestbook-item">
              <img
                src={entry.authorAvatar || '/assets/avatar-ilrksy.jpg'}
                alt={entry.authorName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/assets/avatar-ilrksy.jpg';
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: '0.8rem' }}>{entry.authorName}</strong>
                  {!previewMode&&<button className="btn btn-sm" onClick={async()=>{
                    const u=currentUser||await onRequireSignIn();
                    if(!u)return;
                    try{const r=await fetch('/api/profiles/'+profile.handle+'/comments/'+encodeURIComponent(entry.id)+'/report',{method:'POST',headers:{Authorization:'Bearer '+await u.getIdToken()}});
                    onToast(r.ok?'Reported':'Report failed')}catch{onToast('Report failed')}
                  }}>{lang==='ms'?'Lapor':'Report'}</button>}
                  {currentUser && (currentUser.uid === entry.authorId||currentUser.uid===profile.ownerId) && !previewMode && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '2px 5px' }}
                      onClick={() => handleDeleteGuestbook(entry.id)}
                      aria-label="Delete note"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {entry.message}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderSidebarIdentity = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <AvatarFrame
          src={profile.avatarUrl}
          alt={profile.displayName}
          borderId={profile.avatarBorderId || 'classic_ring'}
          size={94}
          status={presence?.enabled ? presence.status : undefined}
        />
        <div style={{ minWidth: 0 }}>
          {renderDisplayName()}
          <div className="profile-handle-sub" style={{ marginTop: 4 }}>
            <span>/{profile.handle}</span>
            <span>·</span>
            <span>UID {uidLabel}</span>
          </div>
        </div>
      </div>

      {renderBadgeCapsule()}

      {profile.statusText && (
        <div className="status-bubble">
          <span>{profile.statusEmoji || '✦'}</span>
          <span>{profile.statusText}</span>
        </div>
      )}

      {profile.bio && (
        <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          {profile.bio}
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        {profile.company && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Building2 size={14} /> {profile.company}
          </span>
        )}
        {profile.location && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <MapPin size={14} /> {profile.location}
          </span>
        )}
        {profile.githubUsername && (
          <a
            href={`https://github.com/${encodeURIComponent(profile.githubUsername)}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--accent-glow)' }}
          >
            <Github size={14} /> github.com/{profile.githubUsername}
          </a>
        )}
      </div>

      {renderDiscordWidget()}

      {profile.skills && profile.skills.length > 0 && (
        <div className="tag-row">
          {profile.skills.map((s) => (
            <span key={s} className="tag-chip mono">
              {s}
            </span>
          ))}
        </div>
      )}
    </div>
  );

  if(story.enabled)return <StoryProfile customStyle={safeCustomStyle} key={profile.handle} {...{profile,story,entered,previewMode,lang,discord,kudos,starred,onNavigate,onToast,handleKudos,handleLinkClick}} enter={()=>setEntered(true)} comments={renderGuestbookBlock()}/>;
  return (
    <div
      className={`profile-stage ${fontClass} ${previewMode ? 'preview-embedded' : ''} ${
        !entered && !previewMode ? 'veil-locked' : ''
      }`}
      data-theme={profile.themeId || 'obsidian-noir'}
      data-filter={profile.overlayEffect}
      data-scene={scene}
      style={safeCustomStyle}
    >
      {scene && <div className="scene-window" aria-hidden="true"><div data-art={scene} /></div>}
      {!scene && profile.bannerUrl && (
        <div
          className="profile-backdrop-img"
          style={{ backgroundImage: `url(${profile.bannerUrl})` }}
        />
      )}
      <div className="profile-backdrop-scrim" />
      <AmbientCanvas
        effect={profile.bgEffect || 'none'}
        cursorEffect={previewMode ? 'none' : profile.cursorEffect || 'none'}
        accentHex={themeMeta.swatches[2]}
      />
      {profile.overlayEffect && profile.overlayEffect !== 'none' && (
        <div className={`vfx-overlay overlay-${profile.overlayEffect}`} aria-hidden="true" />
      )}

      {/* Signature halo.rip Fullscreen Click-to-Enter Veil */}
      {!entered && !previewMode && (
        <div
          autoFocus className={`enter-veil ${veilLeaving ? 'leaving' : ''}`}
          onClick={handleEnterVeil}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleEnterVeil();
            }
          }}
          role="button"
          tabIndex={0}
        >
          <div className="enter-veil-glow" aria-hidden="true" />
          <AvatarFrame
            src={profile.avatarUrl}
            alt={profile.displayName}
            borderId={profile.avatarBorderId || 'angel_halo'}
            size={84}
          />
          <div className="enter-veil-prompt">
            {profile.enterScreenText || `click anywhere to enter...`}
          </div>
          <div className="mono" style={{ fontSize: '0.73rem', color: 'rgba(255,255,255,0.42)' }}>
            rip.ilrksy.com/{profile.handle}
          </div>
        </div>
      )}

      <div inert={!entered} style={{display:"contents"}}>
      {/* FLOATING MINIMAL CORNER HUD (Zero SaaS Navbar / Footer clutter!) */}
      <div className="profile-corner-hud">
        <div className="hud-group">
          {!previewMode && (
            <button
              className="hud-pill mono"
              onClick={() => onNavigate('/')}
              title="Back to rip.ilrksy.com"
            >
              <Home size={13} /> rip.ilrksy.com
            </button>
          )}
          {profile.audioEnabled && (
            <button
              className={`hud-pill ${isPlaying ? 'active-emerald' : ''}`}
              onClick={toggleAudio}
              title={isPlaying ? 'Pause audio' : 'Play ambient audio'}
            >
              {isPlaying ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <div className={`eq-bars ${isPlaying ? 'playing' : ''}`} style={{ height: 11 }}>
                <span />
                <span />
                <span />
              </div>
            </button>
          )}
        </div>

        <div className="hud-group">
          <span className="hud-pill mono" style={{ cursor: 'default' }}>
            <Eye size={13} /> {(profile.views || 0).toLocaleString()}
          </span>
          <button
            className={`hud-pill mono ${starred ? 'active-emerald' : ''}`}
            onClick={handleKudos}
            disabled={previewMode}
            title="Give Star / Kudos"
          >
            <Star size={13} /> {kudos.toLocaleString()}
          </button>
          {!previewMode && (
            <button className="hud-pill" onClick={() => setShareOpen(true)} title="Share / QR / Embed">
              <Share2 size={13} />
            </button>
          )}
          {!previewMode && (
            <button
              className="hud-pill"
              onClick={() => onNavigate(isOwner ? `/studio?handle=${profile.handle}` : '/studio')}
              title={isOwner ? 'Edit in Studio' : 'Create yours'}
            >
              <Pencil size={13} />
              <span>{isOwner ? (lang === 'ms' ? 'Sunting' : 'Edit') : 'Studio'}</span>
            </button>
          )}
        </div>
      </div>

      {/* PROFILE MAIN CONTENT BY LAYOUT MODE */}
      <div
        className={`profile-inner ${
          profile.layoutMode === 'centered_glass'
            ? 'layout-centered'
            : profile.layoutMode === 'terminal_cli'
              ? 'layout-terminal'
              : ''
        }`}
      >
        {/* LAYOUT 1: CENTERED FROSTED GLASS MONOLITH (Signature halo.rip/rez look!) */}
        {profile.layoutMode === 'centered_glass' && scene && (
          <div className="scene-stack">
            <TiltCard className="p-card scene-card" enabled={tiltOn} maxTilt={4}>
              {scene !== 'onyx' && <div className="scene-banner" data-art={scene}/>}
              <div className="scene-body">
                <div className="scene-who">
                  <AvatarFrame src={profile.avatarUrl} alt={profile.displayName} size={82}
                    borderId={profile.avatarBorderId || 'classic_ring'} status={presence?.enabled ? presence.status : undefined}/>
                  <div>
                    {renderDisplayName()}
                    <TypewriterBio lines={bioLines}/>
                  </div>
                </div>
                {profile.bio && <p className="scene-bio">{profile.bio}</p>}
                {renderSocialDock()}
                <div className="scene-integrations">
                  {renderDiscordWidget()}
                  {profile.githubUsername && <a className="scene-github" href={'https://github.com/'+encodeURIComponent(profile.githubUsername)} rel="noopener noreferrer" target="_blank">
                    <Github size={20}/> @{profile.githubUsername}
                  </a>}
                </div>
                <div className="scene-meta">
                  <span>@{profile.handle}</span>
                  {renderBadgeCapsule()}
                  <button onClick={()=>setDrawerTab(drawerTab==='guestbook'?'github':'guestbook')}
                    aria-label="Guestbook" aria-expanded={drawerTab==='guestbook'} title="Guestbook"><MessageSquare size={14}/>{guestbook.length}</button>
                </div>
              </div>
            </TiltCard>
            {renderAudioWidget()}
            <details className="p-card scene-extra" open={drawerTab==='guestbook'}
              onToggle={e=>{setDrawerTab(e.currentTarget.open?'guestbook':'github')}}>
              <summary>{lang==='ms'?'Pautan & buku pelawat':'Links & guestbook'}</summary>
              {renderLinksCards()}
              {renderReposCards()}
              {renderGuestbookBlock()}
            </details>
          </div>
        )}
        {profile.layoutMode === 'centered_glass' && !scene && (
          <TiltCard className="p-card" enabled={tiltOn} maxTilt={5}>
            {profile.bannerUrl && (
              <div
                className="monolith-banner"
                style={{ backgroundImage: `url(${profile.bannerUrl})` }}
              />
            )}
            <div className={`monolith-body ${profile.bannerUrl ? 'has-banner' : ''}`}>
              <AvatarFrame
                src={profile.avatarUrl}
                alt={profile.displayName}
                borderId={profile.avatarBorderId || 'angel_halo'}
                size={112}
                status={presence?.enabled ? presence.status : undefined}
              />

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                {renderDisplayName()}
                <div className="profile-handle-sub">
                  <span>rip.ilrksy.com/{profile.handle}</span>
                  <span>·</span>
                  <span>UID {uidLabel}</span>
                  {profile.location && (
                    <>
                      <span>·</span>
                      <span>{profile.location}</span>
                    </>
                  )}
                </div>
              </div>

              {renderBadgeCapsule()}

              <TypewriterBio lines={bioLines} />

              {profile.bio && (
                <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.58, color: 'var(--text-secondary)', maxWidth: '48ch' }}>
                  {profile.bio}
                </p>
              )}

              {renderSocialDock()}

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {renderDiscordWidget()}
                {renderAudioWidget()}
              </div>

              {/* Clean Tabbed GitHub + Links + Guestbook Drawer */}
              <div className="profile-tabs-bar" style={{ marginTop: 4 }}>
                <button
                  className={`profile-tab-btn ${drawerTab === 'github' ? 'active' : ''}`}
                  onClick={() => setDrawerTab('github')}
                >
                  <Github size={13} /> GitHub
                </button>
                <button
                  className={`profile-tab-btn ${drawerTab === 'links' ? 'active' : ''}`}
                  onClick={() => setDrawerTab('links')}
                >
                  <Link2 size={13} /> {lang === 'ms' ? 'Pautan & Bio' : 'Links & README'}
                </button>
                <button
                  className={`profile-tab-btn ${drawerTab === 'guestbook' ? 'active' : ''}`}
                  onClick={() => setDrawerTab('guestbook')}
                >
                  <MessageSquare size={13} /> {lang === 'ms' ? 'Pelawat' : 'Guestbook'} ({guestbook.length})
                </button>
              </div>

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {drawerTab === 'github' && (
                  <>
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        background: 'rgba(0,0,0,0.22)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <ContributionGraph seed={profile.contributionSeed || 4091} lang={lang} weeks={28} />
                    </div>
                    {renderReposCards()}
                  </>
                )}

                {drawerTab === 'links' && (
                  <>
                    {renderLinksCards()}
                    {profile.readmeMarkdown && (
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          background: 'rgba(0,0,0,0.22)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="readme-block">{renderSimpleMarkdown(profile.readmeMarkdown)}</div>
                      </div>
                    )}
                    {profile.skills && profile.skills.length > 0 && (
                      <div className="tag-row" style={{ justifyContent: 'center' }}>
                        {profile.skills.map((s) => (
                          <span key={s} className="tag-chip mono">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {drawerTab === 'guestbook' && renderGuestbookBlock()}
              </div>
            </div>
          </TiltCard>
        )}

        {/* LAYOUT 2: GITHUB BENTO (2-Column Developer Profile) */}
        {(profile.layoutMode === 'github_bento' || !profile.layoutMode) && (
          <div className="github-layout">
            <TiltCard className="p-card profile-sidebar" enabled={tiltOn} maxTilt={4}>
              {renderSidebarIdentity()}
            </TiltCard>
            <div className="profile-main-col">
              {profile.audioEnabled && <div className="p-card" style={{ padding: 4 }}>{renderAudioWidget()}</div>}
              {profile.readmeMarkdown && (
                <TiltCard className="p-card profile-section-card" enabled={tiltOn} maxTilt={2.5}>
                  <div className="profile-section-head">
                    <span className="mono">{profile.handle} / README.md</span>
                    <Award size={14} />
                  </div>
                  <div className="readme-block">{renderSimpleMarkdown(profile.readmeMarkdown)}</div>
                </TiltCard>
              )}
              <TiltCard className="p-card profile-section-card" enabled={tiltOn} maxTilt={2.5}>
                <ContributionGraph seed={profile.contributionSeed || 4091} lang={lang} weeks={36} />
              </TiltCard>
              {profile.pinnedRepos?.length > 0 && (
                <div className="p-card profile-section-card">
                  <div className="profile-section-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Github size={14} /> {lang === 'ms' ? 'Repositori Dipin' : 'Pinned Repositories'}
                    </span>
                    <span className="mono">{profile.pinnedRepos.length}</span>
                  </div>
                  {renderReposCards()}
                </div>
              )}
              <div className="p-card profile-section-card">
                <div className="profile-section-head">
                  <span>{lang === 'ms' ? 'Pautan & Sosial' : 'Links & Socials'}</span>
                  <span className="mono">{profile.links?.length || 0}</span>
                </div>
                {renderLinksCards()}
              </div>
              <div className="p-card profile-section-card">
                <div className="profile-section-head">
                  <span>{lang === 'ms' ? 'Buku Pelawat' : 'Visitor Guestbook'}</span>
                  <span className="mono">{guestbook.length}</span>
                </div>
                {renderGuestbookBlock()}
              </div>
            </div>
          </div>
        )}

        {/* LAYOUT 3: TERMINAL CLI */}
        {profile.layoutMode === 'terminal_cli' && (
          <div className="profile-main-col">
            <TiltCard className="p-card" enabled={tiltOn} maxTilt={3.5}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 16px',
                  borderBottom: '1px solid var(--border-subtle)',
                  background: 'rgba(0,0,0,0.35)',
                  fontSize: '0.78rem',
                }}
                className="mono"
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Terminal size={14} style={{ color: 'var(--emerald)' }} />
                  {profile.handle}@rip.ilrksy.com:~ (UID {uidLabel})
                </span>
                <span style={{ color: 'var(--emerald)' }}>ONLINE</span>
              </div>
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
                {renderSidebarIdentity()}
                {renderSocialDock()}
                {renderAudioWidget()}
              </div>
            </TiltCard>
            <div className="p-card profile-section-card">
              <ContributionGraph seed={profile.contributionSeed || 6390} lang={lang} weeks={36} />
            </div>
            {profile.pinnedRepos?.length > 0 && (
              <div className="p-card profile-section-card">{renderReposCards()}</div>
            )}
            <div className="p-card profile-section-card">{renderGuestbookBlock()}</div>
          </div>
        )}

        {/* LAYOUT 4: EDITORIAL SPLIT */}
        {profile.layoutMode === 'editorial_split' && (
          <div className="editorial-layout">
            <div className="profile-main-col">
              {profile.audioEnabled && <div className="p-card" style={{ padding: 4 }}>{renderAudioWidget()}</div>}
              {profile.readmeMarkdown && (
                <div className="p-card profile-section-card">
                  <div className="readme-block">{renderSimpleMarkdown(profile.readmeMarkdown)}</div>
                </div>
              )}
              <div className="p-card profile-section-card">
                <ContributionGraph seed={profile.contributionSeed || 2104} lang={lang} weeks={34} />
              </div>
              {profile.pinnedRepos?.length > 0 && (
                <div className="p-card profile-section-card">{renderReposCards()}</div>
              )}
              <div className="p-card profile-section-card">{renderLinksCards()}</div>
              <div className="p-card profile-section-card">{renderGuestbookBlock()}</div>
            </div>
            <TiltCard className="p-card profile-sidebar" enabled={tiltOn} maxTilt={4}>
              {renderSidebarIdentity()}
            </TiltCard>
          </div>
        )}
      </div>

      </div>
      {shareOpen && (
        <ShareModal
          handle={profile.handle}
          displayName={profile.displayName || profile.handle}
          lang={lang}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
};
