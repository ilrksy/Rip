import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Crown,
  Eye,
  Github,
  Globe,
  MessageSquare,
  Music,
  Pause,
  Play,
  Search,
  Shield,
  Sparkles,
  Star,
} from 'lucide-react';
import type { AvatarBorder, BgEffectId, Language, ProfileDoc, ThemeId, UsernameEffectId } from '../types';
import { THEMES, t } from '../data/themes';
import { AvatarFrame } from './AvatarFrame';
import { AmbientCanvas } from './AmbientCanvas';
import { ContributionGraph } from './ContributionGraph';
import { TiltCard } from './TiltCard';
import { TypewriterBio } from './TypewriterBio';
import { audioEngine } from '../utils/audioEngine';

interface ExploreViewProps {
  templates: React.ReactNode;
  profiles: ProfileDoc[];
  borders: AvatarBorder[];
  lang: Language;
  onNavigate: (path: string) => void;
  onClaimHandle: (handle: string) => void;
  onPickBorderShop: (borderId: string) => void;
}

const CARD_BACKDROPS: Record<string, string> = {
  rez: 'linear-gradient(135deg, rgba(15,23,42,0.5), rgba(2,6,23,0.92)), url(/assets/banner-obsidian.jpg)',
  ilrksy: 'linear-gradient(135deg, rgba(6,78,59,0.4), rgba(9,12,16,0.9)), url(/assets/banner-kyoto.jpg)',
  nova: 'radial-gradient(circle at 20% 20%, rgba(180,83,9,0.28), transparent 60%), linear-gradient(135deg, #27221d, #171411)',
  kuro: 'radial-gradient(circle at 80% 25%, rgba(52,211,153,0.24), transparent 55%), linear-gradient(135deg, #06130c, #040806)',
};

export const ExploreView: React.FC<ExploreViewProps> = ({
  templates,
  profiles,
  borders,
  lang,
  onNavigate,
  onClaimHandle,
  onPickBorderShop,
}) => {
  const [claimInput, setClaimInput] = useState('');
  const [search, setSearch] = useState('');
  const [themeFilter, setThemeFilter] = useState<string>('all');

  // Interactive VFX Sandbox right inside Hero
  const [demoTheme, setDemoTheme] = useState<ThemeId>('obsidian-noir');
  const [demoBorder, setDemoBorder] = useState<string>('angel_halo');
  const [demoBgFx, setDemoBgFx] = useState<BgEffectId>('stars');
  const [demoNameFx, setDemoNameFx] = useState<UsernameEffectId>('sparkle');
  const [demoAudioPlaying, setDemoAudioPlaying] = useState(false);

  const demoThemeMeta = useMemo(
    () => THEMES.find((th) => th.id === demoTheme) || THEMES[2],
    [demoTheme]
  );

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (themeFilter !== 'all' && p.themeId !== themeFilter) return false;
      if (!q) return true;
      return (
        p.handle.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q) ||
        (p.tagline || '').toLowerCase().includes(q) ||
        (p.skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [profiles, search, themeFilter]);

  const showcaseBorders = useMemo(
    () =>
      [
        'angel_halo',
        'obsidian_eclipse',
        'void_lightning',
        'holo_prismatic',
        'crimson_oni',
        'royal_laurel',
      ]
        .map((id) => borders.find((b) => b.id === id))
        .filter((b): b is AvatarBorder => Boolean(b)),
    [borders]
  );

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = claimInput.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'creator';
    onClaimHandle(cleaned);
  };

  const toggleDemoAudio = () => {
    if (demoAudioPlaying) {
      audioEngine.stop();
      setDemoAudioPlaying(false);
    } else {
      audioEngine.setVolume(0.3);
      audioEngine.play('midnight_rain');
      setDemoAudioPlaying(true);
    }
  };

  return (
    <div className="container">
      {/* CENTERED ATMOSPHERIC .RIP HERO */}
      <section className="landing-hero">
        <h1 className="hero-title-center">
          {lang==='ms'?'Satu pautan. ':'Your link. '}
          <TypewriterBio lines={lang==='ms'?['Cerita anda.','Dunia anda.','Gaya anda.']:['Your story.','Your world.','Your sound.']}/>
        </h1>
        <p className="hero-sub-center">
          {lang === 'ms'
            ? 'Bina halaman profil rip.ilrksy.com/<nama> dengan kad kaca 3D, pembina bahagian, tema animasi, muzik, anime dan status Discord.'
            : 'Craft your rip.ilrksy.com/<handle> profile with glass cards, custom sections, synchronized lyrics, anime and live Discord status.'}
        </p>

        <form className="claim-bar-center" onSubmit={handleClaimSubmit}>
          <span className="claim-prefix">rip.ilrksy.com/</span>
          <input
            className="claim-input"
            maxLength={24}
            value={claimInput}
            onChange={(e) => setClaimInput(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
            placeholder={t(lang, 'claimPlaceholder')}
            aria-label="Claim handle"
          />
          <button type="submit" className="btn btn-primary">
            {t(lang, 'claimCta')} <ArrowRight size={14} />
          </button>
        </form>

        <div className="quick-handles-row">
          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {lang === 'ms' ? 'Cuba langsung:' : 'Live previews:'}
          </span>
          {['rez','kuro','kev','777','fe4r','ilrksy','nova'].map((h) => (
            <button key={h} className="btn btn-sm mono" onClick={() => onNavigate(`/${h}`)}>
              /{h}
            </button>
          ))}
        </div>

        {/* INTERACTIVE FULL-BLEED 3D VFX LIVE DEMO STAGE */}
        <div className="landing-vfx-stage" data-theme={demoTheme}>
          <div className="landing-vfx-viewport">
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: 'url(/assets/banner-obsidian.jpg)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                opacity: 0.32,
                filter: 'blur(3px)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(180deg, rgba(4,5,7,0.3) 0%, rgba(4,5,7,0.85) 100%)',
                pointerEvents: 'none',
              }}
            />
            <AmbientCanvas
              effect={demoBgFx}
              cursorEffect="sparkles"
              accentHex={demoThemeMeta.swatches[2]}
            />
            <div className="vfx-overlay overlay-grain" style={{ position: 'absolute' }} />

            {/* Live Interactive 3D Frosted Profile Monolith Preview */}
            <TiltCard
              className="p-card"
              style={{
                position: 'relative',
                zIndex: 8,
                width: '100%',
                maxWidth: 460,
                '--card-alpha': '0.76',
                '--card-blur': '18px',
                '--card-radius': '22px',
              } as React.CSSProperties}
              maxTilt={7}
            >
              <div className="monolith-body" style={{ padding: '26px 24px 22px', gap: 12 }}>
                <AvatarFrame
                  src="/assets/avatar-rez.jpg"
                  alt="rez"
                  borderId={demoBorder}
                  size={104}
                  status="online"
                />

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div className="username-sparkle-wrap">
                    <div
                      className={`profile-display-name ${demoNameFx !== 'none' ? `fx-${demoNameFx}` : ''}`}
                      style={{ fontSize: '1.65rem' }}
                    >
                      rez
                    </div>
                    {demoNameFx === 'sparkle' && (
                      <>
                        <span className="sparkle-mote m1">✦</span>
                        <span className="sparkle-mote m2">✧</span>
                        <span className="sparkle-mote m3">✦</span>
                      </>
                    )}
                  </div>
                  <div className="profile-handle-sub">
                    <span>rip.ilrksy.com/rez</span>
                    <span>·</span>
                    <span>UID #0001</span>
                  </div>
                </div>

                {/* Glowing Icon-Only Badge Capsule */}
                <div className="badge-capsule">
                  <span className="badge-glyph" data-tip="OG Founder">
                    <Crown size={14} style={{ color: '#f59e0b', filter: 'drop-shadow(0 0 6px #f59e0b)' }} />
                  </span>
                  <span className="badge-glyph" data-tip="Pro Verified">
                    <CheckCircle2 size={14} style={{ color: '#58a6ff', filter: 'drop-shadow(0 0 6px #58a6ff)' }} />
                  </span>
                  <span className="badge-glyph" data-tip="Developer">
                    <Code2 size={14} style={{ color: '#3fb950', filter: 'drop-shadow(0 0 6px #3fb950)' }} />
                  </span>
                  <span className="badge-glyph" data-tip="Early Supporter">
                    <Shield size={14} style={{ color: '#e2e8f0', filter: 'drop-shadow(0 0 6px #e2e8f0)' }} />
                  </span>
                </div>

                <TypewriterBio
                  lines={[
                    'systems architect & nocturnal ui craft',
                    '16 animated borders · 8 themes · github sync',
                    'hover card for 3d tilt + sparkle cursor',
                  ]}
                />

                {/* Social Icon Orb Dock */}
                <div className="social-dock">
                  <span className="social-orb" data-label="GitHub"><Github size={17} /></span>
                  <span className="social-orb" data-label="Discord"><MessageSquare size={17} /></span>
                  <span className="social-orb" data-label="Synth Audio"><Music size={17} /></span>
                  <span className="social-orb" data-label="rip.ilrksy.com"><Globe size={17} /></span>
                </div>

                {/* Compact Full-Width Contribution Preview */}
                <div
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'rgba(0,0,0,0.28)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <ContributionGraph seed={4091} lang={lang} weeks={24} />
                </div>

                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 2 }}
                  onClick={() => onNavigate('/rez')}
                >
                  {lang === 'ms' ? 'Buka Skrin Penuh /rez' : 'Launch Fullscreen /rez'} <ArrowRight size={13} />
                </button>
              </div>
            </TiltCard>
          </div>

          {/* LIVE VFX CONTROL DOCK */}
          <div className="landing-vfx-dock">
            {/* Theme Swatches */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>THEME</span>
              {THEMES.slice(0, 6).map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setDemoTheme(th.id)}
                  title={th.name}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    border: demoTheme === th.id ? '2px solid var(--accent-glow)' : '1px solid var(--border-strong)',
                    background: th.swatches[0],
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: th.swatches[2] }} />
                </button>
              ))}
            </div>

            {/* Border Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>BORDER</span>
              {[
                { id: 'angel_halo', label: 'Halo' },
                { id: 'obsidian_eclipse', label: 'Eclipse' },
                { id: 'void_lightning', label: 'Plasma' },
                { id: 'holo_prismatic', label: 'Holo' },
                { id: 'crimson_oni', label: 'Katana' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`btn btn-sm ${demoBorder === b.id ? 'btn-primary' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                  onClick={() => setDemoBorder(b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Canvas & Name VFX Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>VFX</span>
              {(['stars', 'rain', 'embers', 'matrix', 'constellation'] as BgEffectId[]).map((fx) => (
                <button
                  key={fx}
                  type="button"
                  className={`btn btn-sm mono ${demoBgFx === fx ? 'btn-primary' : ''}`}
                  style={{ padding: '4px 9px', fontSize: '0.72rem' }}
                  onClick={() => setDemoBgFx(fx)}
                >
                  {fx}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-sm mono"
                style={{ padding: '4px 9px', fontSize: '0.72rem' }}
                onClick={() => {
                  const seq: UsernameEffectId[] = ['sparkle', 'glitch', 'shimmer', 'rainbow', 'glow_ice'];
                  setDemoNameFx(seq[(seq.indexOf(demoNameFx) + 1) % seq.length]);
                }}
              >
                FX: {demoNameFx}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${demoAudioPlaying ? 'btn-emerald' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                onClick={toggleDemoAudio}
              >
                {demoAudioPlaying ? <Pause size={12} /> : <Play size={12} />} Synth
              </button>
            </div>
          </div>
        </div>
      </section>
      {templates}

      {/* ANIMATED AVATAR BORDERS SHOWCASE RIBBON */}
      <section>
        <div className="section-head" style={{ marginTop: 10 }}>
          <div>
            <h2 className="section-title">
              {lang === 'ms' ? 'Bingkai Avatar VFX Premium (16 Koleksi)' : 'Collectible Animated Avatar Borders (16)'}
            </h2>
            <p className="section-sub">
              {lang === 'ms'
                ? 'Klik mana-mana bingkai untuk mencuba terus pada kad profil anda di Butik.'
                : 'Click any glowing frame to test it live on your profile card in the Boutique.'}
            </p>
          </div>
          <button className="btn btn-sm" onClick={() => onNavigate('/shop')}>
            <Sparkles size={14} /> {lang === 'ms' ? 'Lihat Semua 16 Bingkai' : 'Explore All 16 Borders'}
          </button>
        </div>

        <div className="border-marquee-row">
          {showcaseBorders.map((b, i) => (
            <div
              key={b.id}
              className="border-mini-plinth"
              onClick={() => onPickBorderShop(b.id)}
            >
              <AvatarFrame
                src={i % 3 === 0 ? '/assets/avatar-rez.jpg' : i % 3 === 1 ? '/assets/avatar-ilrksy.jpg' : '/assets/avatar-nova.jpg'}
                alt={b.name}
                borderId={b.id}
                size={68}
              />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{lang === 'ms' ? b.nameMs : b.name}</div>
                <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--amber)' }}>
                  {b.priceCoins} Coins
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BALANCED 2x2 COMMUNITY SHOWCASE DIRECTORY */}
      <section>
        <div className="section-head">
          <div>
            <h2 className="section-title">{t(lang, 'featuredHeading')}</h2>
            <p className="section-sub">{t(lang, 'featuredSub')}</p>
          </div>

          <div className="filter-row">
            <div className="search-box">
              <Search size={14} style={{ color: 'var(--text-muted)' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
              />
            </div>
            <select
              className="pill-select"
              value={themeFilter}
              onChange={(e) => setThemeFilter(e.target.value)}
            >
              <option value="all">{t(lang, 'allThemes')}</option>
              {THEMES.map((th) => (
                <option key={th.id} value={th.id}>
                  {th.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="directory-grid-balanced">
          {filteredProfiles.map((prof) => {
            const th = THEMES.find((x) => x.id === prof.themeId);
            const customBg =
              CARD_BACKDROPS[prof.handle] ||
              (prof.bannerUrl
                ? `url(${prof.bannerUrl})`
                : 'radial-gradient(circle at 25% 25%, rgba(88,166,255,0.22), transparent 60%), #11161f');
            return (
              <TiltCard
                key={prof.handle}
                className="directory-card"
                maxTilt={3.5}
                onClick={() => onNavigate(`/${prof.handle}`)}
              >
                <div className="directory-banner" style={{ backgroundImage: customBg }} />
                <div className="directory-body">
                  <div className="directory-top">
                    <AvatarFrame
                      src={prof.avatarUrl}
                      alt={prof.displayName}
                      borderId={prof.avatarBorderId || 'classic_ring'}
                      size={70}
                      status={prof.discordPresence?.enabled ? prof.discordPresence.status : undefined}
                    />
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <span className="tag-chip mono">UID #{String(prof.uidNumber || 104).padStart(4, '0')}</span>
                      <span className="tag-chip mono">{th?.name || prof.themeId}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="directory-name">{prof.displayName}</h3>
                    <div className="directory-handle">rip.ilrksy.com/{prof.handle}</div>
                  </div>

                  <p className="directory-tagline">{prof.tagline || prof.bio}</p>

                  <div className="tag-row">
                    {(prof.skills || []).slice(0, 4).map((sk) => (
                      <span key={sk} className="tag-chip mono">
                        {sk}
                      </span>
                    ))}
                  </div>

                  <div className="directory-footer">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Eye size={13} /> {(prof.views || 0).toLocaleString()} {t(lang, 'views')}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Star size={13} /> {(prof.kudos || 0).toLocaleString()} {t(lang, 'kudos')}
                    </span>
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </section>
    </div>
  );
};
