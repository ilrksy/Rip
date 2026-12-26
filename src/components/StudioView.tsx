import {Builder} from '../story/Builder';
import {decode} from '../story/model';
import {applyLook,visualSettings} from '../data/gallery';
import { Templates } from './Templates';
import { detectSocial } from '../utils/social';
import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  ExternalLink,
  Github,
  Lock,
  Monitor,
  Play,
  Plus,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  AvatarBorder,
  BgEffectId,
  CursorEffectId,
  FontFamilyId,
  Language,
  LayoutMode,
  OverlayEffectId,
  PinnedRepo,
  ProfileDoc,
  ProfileLink,
  SubscriptionPlan,
  ThemeId,
  UserEntitlement,
  UsernameEffectId,
} from '../types';
import {
  AVATAR_PRESETS,
  BADGE_CATALOG,
  BANNER_PRESETS,
  SYNTH_TRACKS,
  THEMES,
} from '../data/themes';
import { AvatarFrame } from './AvatarFrame';
import { ProfileView } from './ProfileView';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { audioEngine } from '../utils/audioEngine';

interface StudioViewProps {
  draft: ProfileDoc;
  setDraft: React.Dispatch<React.SetStateAction<ProfileDoc>>;
  borders: AvatarBorder[];
  plans: SubscriptionPlan[];
  entitlement: UserEntitlement | null;
  userProfiles: ProfileDoc[];
  currentUser: User | null;
  lang: Language;
  onNavigate: (path: string) => void;
  onRequireSignIn: () => Promise<User | null>;
  onSavedProfile: (profile: ProfileDoc) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

const RESERVED = new Set([
  'api',
  'studio',
  'shop',
  'borders',
  'plans',
  'pricing',
  'explore',
  'login',
  'signup',
  'settings',
  'admin',
  'assets',
]);

export const StudioView: React.FC<StudioViewProps> = ({
  draft,
  setDraft,
  borders,
  plans,
  entitlement,
  userProfiles,
  currentUser,
  lang,
  onNavigate,
  onRequireSignIn,
  onSavedProfile,
  onToast,
}) => {
  const [tab, setTab] = useState<'identity' | 'theme' | 'borders' | 'links' | 'audio' | 'analytics' | 'sections' | 'assets' | 'services'>('identity');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const full=React.useRef<HTMLDialogElement>(null);
  const [fullOpen,openFull]=useState(false);
  const [saving, setSaving] = useState(false);
  const [ghImporting, setGhImporting] = useState(false);
  const [skillInput, setSkillInput] = useState('');

  const ownedBorders = useMemo(
    () => new Set(entitlement?.ownedBorderIds || ['classic_ring', 'github_pulse']),
    [entitlement]
  );

  const activePlan = useMemo(
    () => plans.find((p) => p.id === (entitlement?.planId || 'starter_free')) || plans[0],
    [plans, entitlement]
  );

  const updateField = <K extends keyof ProfileDoc>(key: K, value: ProfileDoc[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleImportGithub = async () => {
    const username = draft.githubUsername.trim();
    if (!username) {
      onToast(
        lang === 'ms' ? 'Masukkan nama pengguna GitHub dahulu.' : 'Enter a GitHub username first.',
        'error'
      );
      return;
    }
    setGhImporting(true);
    try {
      const resp = await fetch(`/api/github/${encodeURIComponent(username)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Import gagal');
      setDraft((prev) => ({
        ...prev,
        displayName: prev.displayName,
        bio: (data.bio || prev.bio).slice(0, 420),
        avatarUrl: data.avatarUrl || prev.avatarUrl,
        location: prev.location,
        company: (data.company || prev.company).slice(0, 64),
        githubUsername: data.githubUsername || prev.githubUsername,
        pinnedRepos:
          Array.isArray(data.pinnedRepos) && data.pinnedRepos.length > 0
            ? data.pinnedRepos
            : prev.pinnedRepos,
        skills:
          Array.isArray(data.skills) && data.skills.length > 0
            ? Array.from(new Set([...data.skills, ...prev.skills])).slice(0, 12)
            : prev.skills,
      }));
      onToast(
        lang === 'ms'
          ? `Berjaya mengimport profil & repositori GitHub @${username}!`
          : `Imported GitHub profile & repositories for @${username}!`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'GitHub import failed', 'error');
    } finally {
      setGhImporting(false);
    }
  };

  const handleSave = async () => {
    const cleanHandle = draft.handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!/^[a-z0-9_-]{2,24}$/.test(cleanHandle) || RESERVED.has(cleanHandle)) {
      onToast(
        lang === 'ms'
          ? 'Handle mesti 2–24 aksara (huruf kecil, nombor, -, _) dan bukan laluan sistem.'
          : 'Handle must be 2–24 lowercase letters/numbers/-/_ and not reserved.',
        'error'
      );
      return;
    }

    if((draft.story||'').length>60000||draft.links.length>20||decode(draft.story).projects.split('\n').filter(v=>v.trim()).length>25){
      onToast('Limit: 20 links, 25 projects and 60,000 characters in sections.','error');return;
    }
    let user = currentUser;
    if (!user) {
      user = await onRequireSignIn();
      if (!user) return;
    }

    setSaving(true);
    try {
      const ref = doc(db, 'profiles', cleanHandle);
      const existingSnap = await getDoc(ref);
      const now = new Date().toISOString();

      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as ProfileDoc;
        if (existingData.ownerId !== user.uid) {
          onToast(
            lang === 'ms'
              ? `Handle rip.ilrksy.com/${cleanHandle} sudah dimiliki pengguna lain. Sila pilih nama unik.`
              : `Handle rip.ilrksy.com/${cleanHandle} is already taken. Choose another handle.`,
            'error'
          );
          setSaving(false);
          return;
        }
      }

      const existing = existingSnap.exists() ? (existingSnap.data() as ProfileDoc) : null;
      const safeBorderId = ownedBorders.has(draft.avatarBorderId)
        ? draft.avatarBorderId
        : 'classic_ring';
      const unlockedBadgeSet = new Set(entitlement?.unlockedBadges || ['early_supporter']);
      unlockedBadgeSet.add('early_supporter');
      const safeBadges = (draft.badges || [])
        .filter((bid) => unlockedBadgeSet.has(bid))
        .slice(0, 10);
      const safeCustomCss = activePlan?.customCssAllowed || (entitlement?.trialUntil||0)>Date.now()
        ? (draft.customCss || '').slice(0, 2000)
        : '';

      const cleanUrl = (u: string, fallback = '') => {
        const s = String(u || '').trim().slice(0, 512);
        if (!s) return fallback;
        if (/^\/assets\/[a-zA-Z0-9_/-]+\.(jpg|jpeg|png|webp|gif|svg)$/.test(s)) return s;
        if (/^https:\/\/[^\s"'()<>]+$/.test(s)) return s;
        return fallback;
      };

      const cleanLinks = (draft.links || []).slice(0, 20).map((l, i) => ({
        id: String(l.id || `lnk_${i}`).slice(0, 32),
        platform: String(l.platform || 'website').slice(0, 24),
        label: String(l.label || 'Link').slice(0, 60),
        sublabel: String(l.sublabel || '').slice(0, 80),
        url: /^https:\/\/[^\s"'()<>]+$/.test(String(l.url || '').trim())
          ? String(l.url).trim().slice(0, 300)
          : 'https://rip.ilrksy.com',
      }));

      const payload: ProfileDoc = {
        ...draft,
        story: draft.story?JSON.stringify(decode(draft.story)):'',
        handle: cleanHandle,
        ownerId: user.uid,
        uidNumber: existing?.uidNumber
          ? Math.round(existing.uidNumber)
          : Math.max(100, Math.round(draft.uidNumber || Math.floor(100 + Math.random() * 899))),
        displayName: (draft.displayName || cleanHandle).trim().slice(0, 64),
        tagline: (draft.tagline || '').trim().slice(0, 120),
        bio: (draft.bio || '').trim().slice(0, 420),
        readmeMarkdown: (draft.readmeMarkdown || '').slice(0, 2000),
        location: (draft.location || '').trim().slice(0, 64),
        company: (draft.company || '').trim().slice(0, 64),
        githubUsername: (draft.githubUsername || '').trim().slice(0, 40),
        statusEmoji: (draft.statusEmoji || '').slice(0, 8),
        statusText: (draft.statusText || '').slice(0, 64),
        avatarUrl: cleanUrl(draft.avatarUrl, '/assets/avatar-ilrksy.jpg'),
        bannerUrl: cleanUrl(draft.bannerUrl, ''),
        avatarBorderId: safeBorderId,
        cardOpacity: Math.round(Math.max(40, Math.min(100, Number(draft.cardOpacity ?? 80)))),
        cardBlur: Math.round(Math.max(0, Math.min(24, Number(draft.cardBlur ?? 16)))),
        borderRadius: Math.round(Math.max(4, Math.min(28, Number(draft.borderRadius ?? 18)))),
        contributionSeed: Math.round(Math.max(1, Math.min(9999999, Number(draft.contributionSeed || 4091)))),
        overlayEffect: draft.overlayEffect || 'grain',
        tiltEnabled: draft.tiltEnabled !== false,
        animatedTitle: Boolean(draft.animatedTitle),
        enterScreenText: (draft.enterScreenText || `click anywhere to enter...`).slice(0, 80),
        audioTitle: (draft.audioTitle || '').slice(0, 80),
        audioArtist: (draft.audioArtist || '').slice(0, 80),
        audioUrl: cleanUrl(draft.audioUrl, ''),
        badges: safeBadges,
        skills: (draft.skills || []).map((s) => String(s).trim().slice(0, 40)).filter(Boolean).slice(0, 16),
        links: cleanLinks,
        linkClicks: existing?.linkClicks ? existing.linkClicks : {},
        pinnedRepos: (draft.pinnedRepos || []).slice(0, 6).map((r) => ({
          name: String(r.name || 'repo').slice(0, 60),
          description: String(r.description || '').slice(0, 160),
          language: String(r.language || 'Code').slice(0, 28),
          languageColor: String(r.languageColor || '#58a6ff').slice(0, 16),
          stars: Math.round(Math.max(0, Number(r.stars || 0))),
          forks: Math.round(Math.max(0, Number(r.forks || 0))),
          url: /^https:\/\/[^\s"'()<>]+$/.test(String(r.url || '').trim())
            ? String(r.url).trim().slice(0, 300)
            : 'https://github.com',
        })),
        customCss: safeCustomCss,
        views: existing ? Math.round(Number(existing.views || 0)) : 0,
        kudos: existing ? Math.round(Number(existing.kudos || 0)) : 0,
        totalClicks: existing ? Math.round(Number(existing.totalClicks || 0)) : 0,
        createdAt: existing ? existing.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(ref, payload);
      const localSaved: ProfileDoc = {
        ...payload,
        createdAt: typeof existing?.createdAt === 'string' ? existing.createdAt : now,
        updatedAt: now,
      };
      setDraft(localSaved);
      onSavedProfile(localSaved);
      onToast(
        lang === 'ms'
          ? `Disimpan · ${draft.isPublic?'Awam':'Peribadi'} · /${cleanHandle}`
          : `Saved · ${draft.isPublic?'Public':'Private'} · /${cleanHandle}`,
        'success'
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `profiles/${cleanHandle}`);
      } catch (wrapped) {
        onToast(wrapped instanceof Error ? wrapped.message : 'Gagal menyimpan profil.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const addLink = () => {
    if(draft.links.length>=20){onToast('Maximum 20 links','info');return}
    const next: ProfileLink = {
      id: `lnk_${Date.now()}`,
      platform: 'website',
      label: 'Pautan Baharu',
      sublabel: 'rip.ilrksy.com',
      url: 'https://rip.ilrksy.com',
    };
    updateField('links', [...(draft.links || []), next].slice(0, 20));
  };

  const updateLink = (idx: number, patch: Partial<ProfileLink>) => {
    const next = [...(draft.links || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField('links', next);
  };

  const removeLink = (idx: number) => {
    updateField(
      'links',
      (draft.links || []).filter((_, i) => i !== idx)
    );
  };

  const addRepo = () => {
    const next: PinnedRepo = {
      name: 'my-project',
      description: 'Projek sumber terbuka atau karya pilihan saya.',
      language: 'TypeScript',
      languageColor: '#3178c6',
      stars: 12,
      forks: 3,
      url: 'https://github.com',
    };
    updateField('pinnedRepos', [...(draft.pinnedRepos || []), next].slice(0, 6));
  };

  const updateRepo = (idx: number, patch: Partial<PinnedRepo>) => {
    const next = [...(draft.pinnedRepos || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField('pinnedRepos', next);
  };

  const removeRepo = (idx: number) => {
    updateField(
      'pinnedRepos',
      (draft.pinnedRepos || []).filter((_, i) => i !== idx)
    );
  };

  const exportConfigJson = () => {
    const blob = new Blob([JSON.stringify(visualSettings(draft), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rip-ilrksy-${draft.handle || 'profile'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importConfigJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        setDraft((prev) => applyLook(prev,visualSettings(parsed)));
        onToast(lang === 'ms' ? 'Konfigurasi tema JSON diimport!' : 'Theme JSON imported!', 'success');
      } catch {
        onToast(lang === 'ms' ? 'Fail JSON tidak sah.' : 'Invalid JSON file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const ctr = draft.views > 0 ? (((draft.totalClicks || 0) / draft.views) * 100).toFixed(1) : '0.0';

  return (
    <div className="studio-shell">
      <aside className="studio-controls">
        <div className="studio-head">
          <div>
            <h1 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>
              {lang === 'ms' ? 'Studio VFX & Profil' : 'Profile & VFX Studio'}
            </h1>
            <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
              rip.ilrksy.com/{draft.handle || 'anda'}
            </span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            <Save size={13} />
            {saving ? '...' : lang === 'ms' ? 'Terbitkan' : 'Publish'}
          </button>
        </div>

        <small style={{padding:'8px 16px',overflowWrap:'anywhere'}}>{draft.isPublic?(lang==='ms'?'Awam':'Public'):(lang==='ms'?'Peribadi':'Private')} · {draft.displayName} {draft.location?' · '+draft.location:''}</small>
        {userProfiles.length > 0 && (
          <div
            style={{
              padding: '8px 16px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.77rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>
              {lang === 'ms' ? 'Profil anda:' : 'Your profiles:'}
            </span>
            <select
              className="pill-select"
              style={{ height: 28, fontSize: '0.75rem' }}
              value={userProfiles.some((p) => p.handle === draft.handle) ? draft.handle : '__new'}
              onChange={(e) => {
                const chosen = userProfiles.find((p) => p.handle === e.target.value);
                if (chosen) setDraft(chosen);
              }}
            >
              {userProfiles.map((p) => (
                <option key={p.handle} value={p.handle}>
                  rip.ilrksy.com/{p.handle}
                </option>
              ))}
              <option value="__new">+ {lang === 'ms' ? 'Handle Baharu' : 'New Handle'}</option>
            </select>
          </div>
        )}

        {/* Clean 3x2 Segmented Tabs Grid (Zero horizontal scrollbar!) */}
        <div className="studio-tabs-grid">
          {[
            { id: 'identity', ms: 'Identiti', en: 'Identity' },
            { id:'sections', ms:'Bahagian', en:'Sections' },
            { id:'assets', ms:'Aset', en:'Assets' },
            { id:'services', ms:'Integrasi', en:'Integrations' },
            { id: 'theme', ms: 'Tema & Kad', en: 'Theme' },
            { id: 'borders', ms: 'Bingkai & VFX', en: 'Borders & VFX' },
            { id: 'links', ms: 'Pautan & Repo', en: 'Links & Repo' },
            { id: 'audio', ms: 'Audio & Veil', en: 'Audio & Veil' },
            { id: 'analytics', ms: 'Analitik & CSS', en: 'Stats & CSS' },
          ].map((item) => (
            <button
              key={item.id}
              className={`studio-tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id as typeof tab)}
            >
              {lang === 'ms' ? item.ms : item.en}
            </button>
          ))}
        </div>

        <div className="studio-form-scroll" key={tab}>
          {['sections','assets','services'].includes(tab)&&<Builder key={draft.handle} draft={draft} tab={tab} ms={lang==='ms'} trial={entitlement?.trialUntil} patch={v=>setDraft(prev=>({...prev,...v}))}/>}
          {tab === 'identity' && (
            <>
              <div className="field">
                <label>
                  <span>URL Handle (rip.ilrksy.com/...)</span>
                  <span className="mono">{draft.handle.length}/24</span>
                </label>
                <input
                  className="input mono"
                  maxLength={24}
                  value={draft.handle}
                  onChange={(e) =>
                    updateField('handle', e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))
                  }
                  placeholder="nama-anda"
                />
              </div>

              <div className="field">
                <label>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Github size={13} /> {lang === 'ms' ? 'Import 1-Klik dari GitHub' : '1-Click GitHub Import'}
                  </span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input mono"
                    maxLength={40}
                    value={draft.githubUsername}
                    onChange={(e) => updateField('githubUsername', e.target.value)}
                    placeholder="cth: ilrksy"
                  />
                  <button className="btn btn-sm" type="button" onClick={handleImportGithub} disabled={ghImporting}>
                    {ghImporting ? '...' : lang === 'ms' ? 'Import' : 'Sync'}
                  </button>
                </div>
              </div>

              <div className="field-row-2">
                <div className="field">
                  <label>{lang === 'ms' ? 'Nama Paparan' : 'Display Name'}</label>
                  <input
                    className="input"
                    maxLength={64}
                    value={draft.displayName}
                    onChange={(e) => updateField('displayName', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>{lang === 'ms' ? 'Organisasi' : 'Company'}</label>
                  <input
                    className="input"
                    maxLength={64}
                    value={draft.company}
                    onChange={(e) => updateField('company', e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Baris Typewriter / Slogan' : 'Typewriter Tagline'}</label>
                <input
                  className="input"
                  maxLength={120}
                  value={draft.tagline}
                  onChange={(e) => updateField('tagline', e.target.value)}
                />
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Biografi' : 'Bio'}</label>
                <textarea
                  className="textarea"
                  maxLength={420}
                  value={draft.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                />
              </div>

              <div className="field-row-2">
                <div className="field">
                  <label>{lang === 'ms' ? 'Lokasi' : 'Location'}</label>
                  <input
                    className="input"
                    maxLength={64}
                    value={draft.location}
                    onChange={(e) => updateField('location', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>{lang === 'ms' ? 'Status Semasa' : 'Status'}</label>
                  <input
                    className="input"
                    maxLength={64}
                    value={draft.statusText}
                    onChange={(e) => updateField('statusText', e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Avatar (Pratetap atau HTTPS URL)' : 'Avatar (Preset or HTTPS URL)'}</label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                  {AVATAR_PRESETS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      className={`pick-tile ${draft.avatarUrl === av.url ? 'active' : ''}`}
                      style={{ flex: 1, alignItems: 'center', padding: 6 }}
                      onClick={() => updateField('avatarUrl', av.url)}
                    >
                      <img
                        src={av.url}
                        alt={av.label}
                        style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <span style={{ fontSize: '0.68rem' }}>{av.label}</span>
                    </button>
                  ))}
                </div>
                <input
                  className="input mono"
                  value={draft.avatarUrl}
                  onChange={(e) => updateField('avatarUrl', e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Latar Belakang Banner' : 'Backdrop Banner'}</label>
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  {BANNER_PRESETS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`btn btn-sm ${draft.bannerUrl === b.url ? 'btn-primary' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => updateField('bannerUrl', b.url)}
                    >
                      {b.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <input
                  className="input mono"
                  value={draft.bannerUrl}
                  onChange={(e) => updateField('bannerUrl', e.target.value)}
                  placeholder="/assets/banner-obsidian.jpg"
                />
              </div>

              <div className="switch-row">
                <span>{lang === 'ms' ? 'Paparkan di Direktori Awam' : 'List in Public Directory'}</span>
                <input
                  type="checkbox"
                  checked={draft.isPublic}
                  onChange={(e) => updateField('isPublic', e.target.checked)}
                />
              </div>

              <div className="switch-row">
                <span>{lang === 'ms' ? 'Kad Aktiviti Discord / IDE' : 'Discord / IDE Presence Card'}</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.discordPresence?.enabled)}
                  onChange={(e) =>
                    updateField('discordPresence', {
                      ...(draft.discordPresence || {
                        username: draft.handle,
                        status: 'online',
                        activity: 'Visual Studio Code',
                        details: 'Building on rip.ilrksy.com',
                      }),
                      enabled: e.target.checked,
                    })
                  }
                />
              </div>
              {draft.discordPresence?.enabled && (
                <label className="field">
                  {lang === 'ms' ? 'ID Discord untuk status langsung (pilihan)' : 'Discord ID for live status (optional)'}
                  <input className="input mono" inputMode="numeric" maxLength={20}
                    placeholder="Discord User ID"
                    value={/^\d+$/.test(draft.discordPresence.username) ? draft.discordPresence.username : ''}
                    onChange={e => updateField('discordPresence', {...draft.discordPresence, username:e.target.value.replace(/\D/g,'')})}/>
                  <small>{lang === 'ms' ? 'ID awam dikongsi melalui Lanyard. Sertai Lanyard dahulu. Kosongkan untuk mod manual.' : 'Public ID shared through Lanyard. Join Lanyard first. Clear to use manual mode.'}</small>
                </label>
              )}
              {draft.discordPresence?.enabled && (
                <div className="field-row-2">
                  <div className="field">
                    <label>{lang === 'ms' ? 'Aktiviti' : 'Activity'}</label>
                    <input
                      className="input"
                      value={draft.discordPresence.activity}
                      onChange={(e) =>
                        updateField('discordPresence', { ...draft.discordPresence, activity: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label>{lang === 'ms' ? 'Butiran' : 'Details'}</label>
                    <input
                      className="input"
                      value={draft.discordPresence.details}
                      onChange={(e) =>
                        updateField('discordPresence', { ...draft.discordPresence, details: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'theme' && (
            <>
              <button className="btn" onClick={()=>onNavigate('/dashboard/templates')}>
                {lang==='ms'?'Buka galeri templat':'Browse all templates'}
              </button>
              <Templates draft={draft} lang={lang} apply={style => {
                setDraft(prev => ({...prev,...style}));
                onToast(lang === 'ms' ? 'Templat digunakan' : 'Template applied', 'success');
              }}/>
              <div className="field">
                <label>{lang==='ms'?'Latar templat':'Template scenery'}</label>
                <select className="select" value={draft.sceneId || 'none'}
                  onChange={e=>updateField('sceneId',e.target.value as ProfileDoc['sceneId'])}>
                  <option value="none">{lang==='ms'?'Guna sepanduk':'Use profile banner'}</option>
                  <option value="maple">Meee 2</option><option value="sky">light blue</option>
                  <option value="winter">Yen Template</option><option value="onyx">asad</option>
                </select>
              </div>
              <div className="field">
                <label>{lang === 'ms' ? 'Pilih Tema Warna (8 Pilihan)' : 'Color Theme (8 Curated)'}</label>
                <div className="mini-card-grid">
                  {THEMES.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      className={`pick-tile ${draft.themeId === th.id ? 'active' : ''}`}
                      onClick={() => updateField('themeId', th.id as ThemeId)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.78rem' }}>{th.name}</strong>
                        <span className="swatch-row">
                          {th.swatches.map((hex, i) => (
                            <span key={i} className="swatch-dot" style={{ background: hex }} />
                          ))}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                        {th.mode === 'dark' ? 'Dark' : 'Light'} · {th.premium ? 'Plus+' : 'Free'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Mod Susun Atur Profil' : 'Profile Layout Engine'}</label>
                <div className="mini-card-grid">
                  {(
                    [
                      { id: 'centered_glass', label: 'Centered Glass', sub: 'Signature halo.rip' },
                      { id: 'github_bento', label: 'GitHub Bento', sub: '2-Column Dev Card' },
                      { id: 'terminal_cli', label: 'Terminal CLI', sub: 'Console Window' },
                      { id: 'editorial_split', label: 'Editorial Split', sub: 'Gallery Layout' },
                    ] as { id: LayoutMode; label: string; sub: string }[]
                  ).map((lay) => (
                    <button
                      key={lay.id}
                      type="button"
                      className={`pick-tile ${draft.layoutMode === lay.id ? 'active' : ''}`}
                      onClick={() => updateField('layoutMode', lay.id)}
                    >
                      <strong style={{ fontSize: '0.8rem' }}>{lay.label}</strong>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{lay.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Tipografi / Fon' : 'Typography'}</label>
                <select
                  className="select"
                  value={draft.fontFamily}
                  onChange={(e) => updateField('fontFamily', e.target.value as FontFamilyId)}
                >
                  <option value="inter">Inter (Clean UI)</option>
                  <option value="jetbrains">JetBrains Mono (Developer / .rip)</option>
                  <option value="space">Space Grotesk (Geometric)</option>
                  <option value="serif">Newsreader (Editorial Serif)</option>
                </select>
              </div>

              <div className="switch-row">
                <span>{lang === 'ms' ? 'Kesan 3D Tilt & Spotlight Kad' : '3D Card Tilt & Spotlight'}</span>
                <input
                  type="checkbox"
                  checked={draft.tiltEnabled !== false}
                  onChange={(e) => updateField('tiltEnabled', e.target.checked)}
                />
              </div>

              <div className="field">
                <label>
                  <span>{lang === 'ms' ? 'Kelegapan Kaca Kad' : 'Glass Opacity'}</span>
                  <span className="mono">{draft.cardOpacity}%</span>
                </label>
                <input
                  type="range"
                  min={45}
                  max={100}
                  value={draft.cardOpacity}
                  onChange={(e) => updateField('cardOpacity', Number(e.target.value))}
                />
              </div>

              <div className="field">
                <label>
                  <span>{lang === 'ms' ? 'Kabur Kaca (Backdrop Blur)' : 'Glass Blur'}</span>
                  <span className="mono">{draft.cardBlur}px</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={draft.cardBlur}
                  onChange={(e) => updateField('cardBlur', Number(e.target.value))}
                />
              </div>

              <div className="field">
                <label>
                  <span>{lang === 'ms' ? 'Lengkungan Sudut' : 'Border Radius'}</span>
                  <span className="mono">{draft.borderRadius}px</span>
                </label>
                <input
                  type="range"
                  min={4}
                  max={28}
                  value={draft.borderRadius}
                  onChange={(e) => updateField('borderRadius', Number(e.target.value))}
                />
              </div>
            </>
          )}

          {tab === 'borders' && (
            <>
              <div className="field">
                <label>
                  <span>{lang === 'ms' ? '16 Bingkai Avatar Beranimasi' : '16 Animated Avatar Borders'}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '2px 8px', color: 'var(--accent-glow)' }}
                    onClick={() => onNavigate('/shop')}
                  >
                    <Sparkles size={12} /> {lang === 'ms' ? 'Butik' : 'Boutique'}
                  </button>
                </label>
                <div className="mini-card-grid">
                  {borders.map((b) => {
                    const owned = ownedBorders.has(b.id) || b.priceCoins === 0;
                    const active = draft.avatarBorderId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        className={`pick-tile ${active ? 'active' : ''}`}
                        style={{ alignItems: 'center', textAlign: 'center', padding: '12px 8px' }}
                        onClick={() => {
                          if (!owned) {
                            onToast(
                              lang === 'ms'
                                ? `Pratonton "${b.nameMs}" aktif! Buka di Butik untuk menerbitkannya.`
                                : `Previewing "${b.name}"! Unlock in Boutique to publish.`,
                              'info'
                            );
                          }
                          updateField('avatarBorderId', b.id);
                        }}
                      >
                        <AvatarFrame src={draft.avatarUrl} alt={b.name} borderId={b.id} size={46} />
                        <strong style={{ fontSize: '0.75rem' }}>{lang === 'ms' ? b.nameMs : b.name}</strong>
                        <span
                          className="mono"
                          style={{
                            fontSize: '0.67rem',
                            color: owned ? 'var(--emerald)' : 'var(--amber)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          {!owned && <Lock size={10} />}
                          {owned ? (lang === 'ms' ? 'Dimiliki' : 'Owned') : `${b.priceCoins} Coins`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field-row-2">
                <div className="field">
                  <label>{lang === 'ms' ? 'VFX Nama' : 'Username VFX'}</label>
                  <select
                    className="select"
                    value={draft.usernameEffect}
                    onChange={(e) => updateField('usernameEffect', e.target.value as UsernameEffectId)}
                  >
                    <option value="sparkle">Sparkle Dust (.rip)</option>
                    <option value="shimmer">Metallic Shimmer</option>
                    <option value="glow_ice">Ice Neon Glow</option>
                    <option value="glitch">Chromatic Glitch</option>
                    <option value="rainbow">Iridescent Prism</option>
                    <option value="typewriter">Typewriter Caret</option>
                    <option value="none">Clean (None)</option>
                  </select>
                </div>
                <div className="field">
                  <label>{lang === 'ms' ? 'VFX Latar Canvas' : 'Canvas BG VFX'}</label>
                  <select
                    className="select"
                    value={draft.bgEffect}
                    onChange={(e) => updateField('bgEffect', e.target.value as BgEffectId)}
                  >
                    <option value="stars">Starfield Drift</option>
                    <option value="constellation">Constellation Mesh</option>
                    <option value="rain">Nocturnal Rain</option>
                    <option value="embers">Rising Embers</option>
                    <option value="matrix">Matrix Code Rain</option>
                    <option value="snow">Soft Snowfall</option>
                    <option value="fireflies">Accent Fireflies</option>
                    <option value="none">Clean (None)</option>
                  </select>
                </div>
              </div>

              <div className="field-row-2">
                <div className="field">
                  <label>{lang === 'ms' ? 'VFX Kursor' : 'Cursor VFX'}</label>
                  <select
                    className="select"
                    value={draft.cursorEffect}
                    onChange={(e) => updateField('cursorEffect', e.target.value as CursorEffectId)}
                  >
                    <option value="sparkles">Falling Sparkles (.rip)</option>
                    <option value="ring">Magnetic Halo Ring</option>
                    <option value="crosshair">Tactical Crosshair</option>
                    <option value="trail">Comet Trail</option>
                    <option value="none">Default System</option>
                  </select>
                </div>
                <div className="field">
                  <label>{lang === 'ms' ? 'Lapisan Skrin' : 'Screen Overlay'}</label>
                  <select
                    className="select"
                    value={draft.overlayEffect || 'grain'}
                    onChange={(e) => updateField('overlayEffect', e.target.value as OverlayEffectId)}
                  >
                    <option value="grain">35mm Film Grain</option>
                    <option value="scanlines">CRT Scanlines</option>
                    <option value="vignette">Noir Vignette</option>
                    <option value="aurora">Polar Aurora</option>
                    <option value="light_leak">Analog Light Leak</option>
                    <option value="silver">Silver Monochrome</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Lencana Profil Dipaparkan' : 'Displayed Badges'}</label>
                <div className="tag-row">
                  {Object.values(BADGE_CATALOG).map((bg) => {
                    const unlockedSet = new Set(entitlement?.unlockedBadges || ['early_supporter']);
                    unlockedSet.add('early_supporter');
                    const unlocked = unlockedSet.has(bg.id);
                    const active = (draft.badges || []).includes(bg.id) && unlocked;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                        style={{ opacity: unlocked ? 1 : 0.6 }}
                        onClick={() => {
                          if (!unlocked) {
                            onToast(
                              lang === 'ms'
                                ? `Lencana "${bg.labelMs}" dibuka melalui Pelan Langganan Plus/Pro/OG.`
                                : `"${bg.labelEn}" requires an eligible plan or staff assignment.`,
                              'info'
                            );
                            return;
                          }
                          const next = active
                            ? draft.badges.filter((id) => id !== bg.id)
                            : [...draft.badges, bg.id].slice(0, 10);
                          updateField('badges', next);
                        }}
                      >
                        {!unlocked && <Lock size={11} />}
                        {lang === 'ms' ? bg.labelMs : bg.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'links' && (
            <>
              <div className="field">
                <label>
                  <span>{lang === 'ms' ? 'Pautan & Ikon Sosial' : 'Social Links & Icons'}</span>
                  <button type="button" className="btn btn-sm" onClick={addLink}>
                    <Plus size={13} /> {lang === 'ms' ? 'Tambah' : 'Add'}
                  </button>
                </label>
                {(draft.links || []).map((link, idx) => (
                  <div
                    key={link.id}
                    style={{
                      padding: 10,
                      borderRadius: 11,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6 }}>
                      <select
                        className="select"
                        style={{ width: 110 }}
                        value={link.platform}
                        onChange={(e) => updateLink(idx, { platform: e.target.value })}
                      >
                        <option value="github">GitHub</option>
                        <option value="discord">Discord</option>
                        <option value="x">X / Twitter</option>
                        <option value="spotify">Spotify</option>
                        <option value="youtube">YouTube</option>
                        <option value="instagram">Instagram</option>
                        <option value="telegram">Telegram</option>
                        <option value="linkedin">LinkedIn</option>
                        <option value="twitch">Twitch</option>
                        <option value="tiktok">TikTok</option>
                        <option value="website">Website</option>
                      </select>
                      <input
                        className="input"
                        value={link.label}
                        onChange={(e) => updateLink(idx, { label: e.target.value })}
                        placeholder="Label"
                      />
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeLink(idx)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="field-row-2">
                      <input
                        className="input"
                        value={link.sublabel || ''}
                        onChange={(e) => updateLink(idx, { sublabel: e.target.value })}
                        placeholder="Sublabel"
                      />
                      <input
                        className="input mono"
                        value={link.url}
                        onChange={(e) => {
                          const url = e.target.value;
                          const match = detectSocial(url);
                          const previous = detectSocial(link.url);
                          const auto = link.label === 'Pautan Baharu' || link.label === previous?.label;
                          updateLink(idx, match ? {
                            url, platform: match.platform,
                            label: auto ? match.label : link.label,
                            sublabel: link.sublabel === previous?.sublabel || link.sublabel === 'rip.ilrksy.com' ? match.sublabel : link.sublabel
                          } : {url});
                        }}
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="field">
                <label>
                  <span>{lang === 'ms' ? 'Repositori Dipin (GitHub Style)' : 'Pinned Repositories'}</span>
                  <button type="button" className="btn btn-sm" onClick={addRepo}>
                    <Plus size={13} /> {lang === 'ms' ? 'Tambah' : 'Add'}
                  </button>
                </label>
                {(draft.pinnedRepos || []).map((repo, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 10,
                      borderRadius: 11,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="input mono"
                        value={repo.name}
                        onChange={(e) => updateRepo(idx, { name: e.target.value })}
                        placeholder="repo-name"
                      />
                      <input
                        className="input"
                        style={{ width: 108 }}
                        value={repo.language}
                        onChange={(e) => updateRepo(idx, { language: e.target.value })}
                        placeholder="TypeScript"
                      />
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeRepo(idx)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      className="input"
                      value={repo.description}
                      onChange={(e) => updateRepo(idx, { description: e.target.value })}
                      placeholder="Short description..."
                    />
                  </div>
                ))}
              </div>

              <div className="field">
                <label>{lang === 'ms' ? 'Tag Kemahiran' : 'Skills Tags'}</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    placeholder="cth: Rust, Shaders, Go..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && skillInput.trim()) {
                        e.preventDefault();
                        updateField('skills', Array.from(new Set([...(draft.skills || []), skillInput.trim()])).slice(0, 16));
                        setSkillInput('');
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      if (!skillInput.trim()) return;
                      updateField('skills', Array.from(new Set([...(draft.skills || []), skillInput.trim()])).slice(0, 16));
                      setSkillInput('');
                    }}
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <div className="tag-row">
                  {(draft.skills || []).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="tag-chip mono"
                      style={{ cursor: 'pointer' }}
                      onClick={() => updateField('skills', draft.skills.filter((item) => item !== s))}
                    >
                      {s} ×
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>README.md Markdown</label>
                <textarea
                  className="textarea mono"
                  style={{ minHeight: 100, fontSize: '0.78rem' }}
                  maxLength={2000}
                  value={draft.readmeMarkdown}
                  onChange={(e) => updateField('readmeMarkdown', e.target.value)}
                />
              </div>
            </>
          )}

          {tab === 'audio' && (
            <>
              <div className="switch-row">
                <span>{lang === 'ms' ? 'Aktifkan Skrin Klik-untuk-Masuk' : 'Click-to-Enter Veil'}</span>
                <input
                  type="checkbox"
                  checked={draft.enterScreenEnabled}
                  onChange={(e) => updateField('enterScreenEnabled', e.target.checked)}
                />
              </div>

              {draft.enterScreenEnabled && (
                <div className="field">
                  <label>{lang === 'ms' ? 'Teks Skrin Masuk' : 'Enter Veil Prompt'}</label>
                  <input
                    className="input mono"
                    maxLength={80}
                    value={draft.enterScreenText}
                    onChange={(e) => updateField('enterScreenText', e.target.value)}
                  />
                </div>
              )}

              <div className="switch-row">
                <span>{lang === 'ms' ? 'Animasi Tajuk Tab Pelayar' : 'Animated Browser Tab Title'}</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.animatedTitle)}
                  onChange={(e) => updateField('animatedTitle', e.target.checked)}
                />
              </div>

              <div className="switch-row">
                <span>{lang === 'ms' ? 'Aktifkan Pemain Audio Ambien' : 'Ambient Audio Player'}</span>
                <input
                  type="checkbox"
                  checked={draft.audioEnabled}
                  onChange={(e) => updateField('audioEnabled', e.target.checked)}
                />
              </div>

              {draft.audioEnabled && (
                <>
                  <div className="field">
                    <label>{lang === 'ms' ? 'Pilih Trek Ambien Terbina' : 'Built-in Synth Track'}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {SYNTH_TRACKS.map((tr) => (
                        <div
                          key={tr.id}
                          className={`pick-tile ${draft.audioTrackId === tr.id ? 'active' : ''}`}
                          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                          onClick={() => {
                            updateField('audioTrackId', tr.id);
                            updateField('audioTitle', tr.title);
                            updateField('audioArtist', tr.artist);
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: '0.82rem' }}>{tr.title}</strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                              {lang === 'ms' ? tr.moodMs : tr.moodEn} · {tr.bpm} BPM
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              audioEngine.play(tr.id);
                              window.setTimeout(() => audioEngine.stop(), 4500);
                            }}
                          >
                            <Play size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="field-row-2">
                    <div className="field">
                      <label>{lang === 'ms' ? 'Tajuk Lagu' : 'Track Title'}</label>
                      <input
                        className="input"
                        value={draft.audioTitle}
                        onChange={(e) => updateField('audioTitle', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>{lang === 'ms' ? 'Artis' : 'Artist'}</label>
                      <input
                        className="input"
                        value={draft.audioArtist}
                        onChange={(e) => updateField('audioArtist', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>{lang === 'ms' ? 'URL Audio HTTPS Pilihan' : 'Custom HTTPS Audio URL'}</label>
                    <input
                      className="input mono"
                      value={draft.audioUrl}
                      onChange={(e) => updateField('audioUrl', e.target.value)}
                      placeholder="https://example.com/track.mp3"
                    />
                  </div>
                </>
              )}
            </>
          )}

          {tab === 'analytics' && (
            <>
              <div className="mini-card-grid">
                <div className="pick-tile" style={{ cursor: 'default' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    {lang === 'ms' ? 'Jumlah Paparan' : 'Total Views'}
                  </span>
                  <strong className="mono" style={{ fontSize: '1.2rem' }}>
                    {(draft.views || 0).toLocaleString()}
                  </strong>
                </div>
                <div className="pick-tile" style={{ cursor: 'default' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    {lang === 'ms' ? 'Kadar Klik (CTR)' : 'Link CTR'}
                  </span>
                  <strong className="mono" style={{ fontSize: '1.2rem', color: 'var(--emerald)' }}>
                    {ctr}%
                  </strong>
                </div>
              </div>

              <div className="field">
                <label>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <BarChart3 size={13} /> {lang === 'ms' ? 'Prestasi Pautan' : 'Link Clicks'}
                  </span>
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(draft.links || []).map((l) => (
                    <div
                      key={l.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8rem',
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'var(--bg-inset)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span>{l.label}</span>
                      <span className="mono" style={{ color: 'var(--accent-glow)' }}>
                        {(draft.linkClicks?.[l.id] ?? l.clicks ?? 0)} {lang === 'ms' ? 'klik' : 'clicks'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>
                  <span>Custom CSS Variables ({activePlan?.customCssAllowed || (entitlement?.trialUntil||0)>Date.now() ? 'Pro Active' : 'Pro+'})</span>
                </label>
                <textarea
                  className="textarea mono"
                  style={{ fontSize: '0.77rem', minHeight: 88 }}
                  value={draft.customCss}
                  onChange={(e) => updateField('customCss', e.target.value)}
                  placeholder={`--accent-glow: #38bdf8;\n--emerald: #34d399;`}
                />
              </div>

              <div className="field-row-2">
                <button type="button" className="btn btn-sm" onClick={exportConfigJson}>
                  <Download size={13} /> {lang === 'ms' ? 'Eksport tema JSON' : 'Export theme JSON'}
                </button>
                <label className="btn btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                  <Upload size={13} /> {lang === 'ms' ? 'Import theme JSON' : 'Import theme JSON'}
                  <input type="file" accept="application/json" hidden onChange={importConfigJson} />
                </label>
              </div>
            </>
          )}
        </div>
      </aside>

      <dialog className="studio-full" ref={full} onClose={()=>openFull(false)}>
        <button className="btn" onClick={()=>full.current?.close()}>{lang==='ms'?'Tutup':'Close'}</button>
        {fullOpen&&<ProfileView previewIntro profile={draft} lang={lang} currentUser={currentUser} previewMode onNavigate={onNavigate} onRequireSignIn={onRequireSignIn} onToast={onToast}/>}
      </dialog>
      <section className="studio-preview-pane">
        <div className="studio-preview-bar">
          <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {lang === 'ms' ? 'Pratonton Langsung:' : 'Live Preview:'}{' '}
            <strong style={{ color: 'var(--text-primary)' }}>rip.ilrksy.com/{draft.handle || 'anda'}</strong>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {location.protocol !== 'file:' && (
              <a className="btn btn-sm" href="/preview/rez" target="_blank" rel="noreferrer">
                {lang === 'ms' ? 'Cuba hiasan' : 'Try decorations'}
              </a>
            )}
            <button
              className={`btn btn-sm ${viewport === 'desktop' ? 'btn-primary' : ''}`}
              onClick={() => setViewport('desktop')}
              title="Desktop preview"
            >
              <Monitor size={14} />
            </button>
            <button
              className={`btn btn-sm ${viewport === 'mobile' ? 'btn-primary' : ''}`}
              onClick={() => setViewport('mobile')}
              title="Mobile preview"
            >
              <Smartphone size={14} />
            </button>
            <button className="btn btn-sm" onClick={() => {openFull(true);full.current?.showModal()}}>
              <ExternalLink size={13} /> {lang === 'ms' ? 'Skrin Penuh' : 'Fullscreen'}
            </button>
          </div>
        </div>

        <div className="studio-preview-canvas">
          <div className={`preview-device-frame ${viewport}`}>
            {!fullOpen&&<ProfileView
              profile={draft}
              lang={lang}
              currentUser={currentUser}
              previewMode
              onNavigate={onNavigate}
              onRequireSignIn={onRequireSignIn}
              onToast={onToast}
            />}
          </div>
        </div>
      </section>
    </div>
  );
};
