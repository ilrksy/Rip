import { TemplateGallery } from './components/TemplateGallery';
import { Templates } from './components/Templates';
import {applyLook} from "./data/gallery";
import {IdentityMenu,finishDiscord} from './components/IdentityMenu';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Coins,
  Compass,
  Crown,
  ExternalLink,
  Globe,
  LogOut,
  Palette,
  Sliders,
  Sparkles,
  Layers,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AvatarBorder,
  GuestbookEntry,
  Language,
  OrderRecord,
  ProfileDoc,
  SubscriptionPlan,
  ThemeId,
  UserEntitlement,
} from './types';
import { THEMES, t } from './data/themes';
import { DEFAULT_BORDERS, DEFAULT_PLANS, DEFAULT_PROFILES } from './data/defaults';
import {
  auth,
  db,
  getAuthHeaders,
  getStandaloneUrl,
  handleFirestoreError,
  OperationType,

  signOutUser,
} from './firebase';
import { ExploreView } from './components/ExploreView';
import { ProfileView } from './components/ProfileView';
import { StudioView } from './components/StudioView';
import { ShopView } from './components/ShopView';
import { PlansView } from './components/PlansView';
import { ShareModal } from './components/ShareModal';

function createBlankDraft(handle = 'my-profile', user?: User | null): ProfileDoc {
  const now = new Date().toISOString();
  return {
    handle,
    ownerId: user?.uid || '',
    isPublic: false,
    uidNumber: 108,
    displayName: handle,
    tagline: 'creative developer & nocturnal ui craft',
    bio: 'mencipta pengalaman web moden, sistem reka bentuk dan identiti unik di bawah rip.ilrksy.com.',
    readmeMarkdown: `### // ${handle}\n- Membina aplikasi dan projek sumber terbuka\n- Sila klik pautan di bawah untuk berhubung`,
    location: 'Malaysia',
    company: '@rip-ilrksy',
    githubUsername: '',
    statusEmoji: '✦',
    statusText: 'sedang membina sesuatu yang menarik',
    avatarUrl: '/assets/avatar-ilrksy.jpg',
    bannerUrl: '/assets/banner-obsidian.jpg',
    avatarBorderId: 'github_pulse',
    themeId: 'obsidian-noir',
    layoutMode: 'centered_glass',
    cardOpacity: 76,
    cardBlur: 18,
    borderRadius: 20,
    fontFamily: 'jetbrains',
    usernameEffect: 'sparkle',
    bgEffect: 'stars',
    cursorEffect: 'sparkles',
    overlayEffect: 'grain',
    tiltEnabled: true,
    animatedTitle: true,
    enterScreenEnabled: false,
    enterScreenText: `click anywhere to enter...`,
    audioEnabled: true,
    audioTrackId: 'midnight_rain',
    audioTitle: 'Midnight Rain Protocol',
    audioArtist: 'rip.audio // 01',
    audioUrl: '',
    badges: ['early_supporter'],
    skills: ['TypeScript', 'React', 'Node.js', 'UI Craft'],
    links: [
      { id: 'def1', platform: 'github', label: 'GitHub', sublabel: 'Repositori & Kod', url: 'https://github.com', clicks: 0 },
      { id: 'def2', platform: 'discord', label: 'Discord', sublabel: 'Komuniti & Chat', url: 'https://discord.com', clicks: 0 },
      { id: 'def3', platform: 'website', label: 'rip.ilrksy.com', sublabel: 'Portfolio', url: 'https://rip.ilrksy.com', clicks: 0 },
    ],
    pinnedRepos: [
      {
        name: 'starter-showcase',
        description: 'Projek pilihan pertama saya di rip.ilrksy.com.',
        language: 'TypeScript',
        languageColor: '#3178c6',
        stars: 42,
        forks: 5,
        url: 'https://github.com',
      },
    ],
    discordPresence: {
      enabled: true,
      username: handle,
      status: 'online',
      activity: 'Visual Studio Code',
      details: `Customizing rip.ilrksy.com/${handle}`,
    },
    contributionSeed: 5120,
    customCss: '',
    views: 0,
    kudos: 0,
    totalClicks: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export const App: React.FC = () => {
  const [routePath, setRoutePath] = useState<string>(() => window.location.pathname || '/');
  const [siteTheme, setSiteTheme] = useState<ThemeId>('obsidian-noir');
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved=localStorage.getItem('rip.lang');
      if (saved==='ms' || saved==='en') return saved;
    } catch { /* use route default */ }
    return window.location.pathname.startsWith('/dashboard/templates') ? 'en' : 'ms';
  });
  const switchLanguage = () => {
    const next = lang==='ms'?'en':'ms';
    setLang(next);
    try { localStorage.setItem('rip.lang',next); } catch { /* session only */ }
  };
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [domainModalOpen, setDomainModalOpen] = useState(false);
  const [shopInitialBorder, setShopInitialBorder] = useState<string>('angel_halo');

  const [currentUser, setCurrentUser] = useState<User | null>(null);


  // Instant 0ms hydration from shared defaults, live-updated immediately by Firestore
  const [borders, setBorders] = useState<AvatarBorder[]>(DEFAULT_BORDERS);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [publicProfiles, setPublicProfiles] = useState<ProfileDoc[]>(DEFAULT_PROFILES);
  const [entitlement, setEntitlement] = useState<UserEntitlement | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [userProfiles, setUserProfiles] = useState<ProfileDoc[]>([]);

  const [activeProfile, setActiveProfile] = useState<ProfileDoc | null>(null);
  const [activeGuestbook, setActiveGuestbook] = useState<GuestbookEntry[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileNotFound, setProfileNotFound] = useState(false);

  const [draft, setDraft] = useState<ProfileDoc>(() => createBlankDraft('my-profile'));
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'success' | 'error' } | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, type });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', siteTheme);
  }, [siteTheme]);

  useEffect(() => {
    const onPop = () => setRoutePath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((target: string) => {
    const url = new URL(target, window.location.origin);
    window.history.pushState({}, '', url.pathname + url.search);
    setRoutePath(url.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Sync live Firestore catalog & public profiles
  useEffect(() => {
    fetch('/api/bootstrap')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.borders) && data.borders.length > 0) setBorders(data.borders);
        if (Array.isArray(data.plans) && data.plans.length > 0) setPlans(data.plans);
        if (Array.isArray(data.profiles) && data.profiles.length > 0) setPublicProfiles(data.profiles);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'profiles'), where('isPublic', '==', true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ handle: d.id, ...(d.data() as Omit<ProfileDoc, 'handle'>) }))
          .sort((a, b) => (b.views || 0) - (a.views || 0));
        if (list.length > 0) setPublicProfiles(list);
      },
      () => {}
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    let unsubEnt: Unsubscribe | null = null;
    let unsubMine: Unsubscribe | null = null;
    let unsubOrders: Unsubscribe | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      unsubEnt?.();
      unsubMine?.();
      unsubOrders?.();
      unsubEnt = null;
      unsubMine = null;
      unsubOrders = null;

      setCurrentUser(user);
      if (!user) {
        setDraft(prev=>prev.ownerId?createBlankDraft():prev);
        setEntitlement(null);
        setOrders([]);
        setUserProfiles([]);
        return;
      }



      try {
        const headers = await getAuthHeaders();
        const resp = await fetch('/api/account/init', { method: 'POST', headers });
        if (resp.ok) {
          const initData = await resp.json();
          if (initData.entitlement) setEntitlement(initData.entitlement);
          if (Array.isArray(initData.orders)) setOrders(initData.orders);
          if (Array.isArray(initData.userProfiles) && initData.userProfiles.length > 0) {
            setUserProfiles(initData.userProfiles);
            setDraft((prev) => (prev.ownerId === user.uid ? prev : initData.userProfiles[0]));
          } else {
            const suggested = 'creator-'+crypto.randomUUID().slice(0,6);
            setDraft((prev) =>
              prev.handle === 'my-profile'
                ? createBlankDraft(suggested || 'creator', user)
                : { ...prev, ownerId: user.uid, avatarUrl: prev.avatarUrl || '/assets/avatar-ilrksy.jpg' }
            );
          }
        }
      } catch {
        // listeners below attach cleanly
      }

      unsubEnt = onSnapshot(
        doc(db, 'entitlements', user.uid),
        (snap) => {
          if (snap.exists()) setEntitlement(snap.data() as UserEntitlement);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `entitlements/${user.uid}`)
      );

      unsubMine = onSnapshot(
        query(collection(db, 'profiles'), where('ownerId', '==', user.uid)),
        (snap) => {
          const rows = snap.docs.map((d) => ({
            handle: d.id,
            ...(d.data() as Omit<ProfileDoc, 'handle'>),
          }));
          setUserProfiles(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'profiles')
      );

      unsubOrders = onSnapshot(
        query(collection(db, 'orders'), where('ownerId', '==', user.uid)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
            .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
          setOrders(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
      );
    });

    return () => {
      unsubAuth();
      unsubEnt?.();
      unsubMine?.();
      unsubOrders?.();
    };
  }, []);

  const signInResult = useRef<((u: User|null)=>void)|null>(null);
  const [accountMenu,openAccount] = useState(false);
  const handleSignIn=useCallback(()=>new Promise<User|null>(resolve=>{
    signInResult.current?.(null);
    signInResult.current=resolve;
    openAccount(true);
  }),[]);
  useEffect(()=>{void finishDiscord().catch(()=>showToast('Discord login failed','error'))},[showToast]);
  const cleanRoute = routePath.replace(/^\/+|\/+$/g, '').toLowerCase();
  const isGallery = cleanRoute === 'dashboard/templates';
  const isKnownAppPage =
    isGallery ||
    cleanRoute === '' ||
    cleanRoute === 'explore' ||
    cleanRoute === 'studio' ||
    cleanRoute === 'shop' ||
    cleanRoute === 'borders' ||
    cleanRoute === 'plans' ||
    cleanRoute === 'pricing';

  // Fullscreen standalone profile mode hides global navbar & footer!
  const isStandaloneProfileRoute = !isKnownAppPage;

  useEffect(() => {
    if (isKnownAppPage) {
      setActiveProfile(null);
      setProfileNotFound(false);
      return;
    }
    let cancelled = false;

    // Instant pre-hydration if handle is in local showcase cache so zero blank flash!
    const localHit = publicProfiles.find((p) => p.handle === cleanRoute) || null;
    setActiveGuestbook([]);
    if (localHit) {
      setActiveProfile(localHit);
      setProfileLoading(false);
    } else {
      setActiveProfile(null);
      setProfileLoading(true);
    }
    setProfileNotFound(false);

    (async () => {
      try {
        const headers = await getAuthHeaders();
        const resp = await fetch(`/api/profiles/${encodeURIComponent(cleanRoute)}`, { headers });
        if (!resp.ok) {
          if (!cancelled && (!localHit || resp.status===404)) {
            setActiveProfile(null);
            setProfileNotFound(true);
          }
          return;
        }
        const data = await resp.json();
        if (!cancelled) {
          setActiveProfile(data.profile);
          setActiveGuestbook(Array.isArray(data.guestbook) ? data.guestbook : []);
        }
      } catch {
        if (!cancelled && !localHit) setProfileNotFound(true);
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cleanRoute, isKnownAppPage]);

  const handleClaimHandle = (handle: string) => {
    setDraft((prev) => ({
      ...prev,
      handle,
      displayName: prev.displayName === 'my-profile' ? handle : prev.displayName,
      enterScreenText: `click anywhere to enter rip.ilrksy.com/${handle}`,
    }));
    navigate('/studio');
  };

  const handleEntitlementUpdated = (nextEnt: UserEntitlement, newOrder?: OrderRecord) => {
    setEntitlement(nextEnt);
    if (newOrder) {
      setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    }
  };

  const handleEquipBorder = (borderId: string) => {
    setDraft((prev) => ({ ...prev, avatarBorderId: borderId }));
  };

  const handleSavedProfile = (saved: ProfileDoc) => {
    setPublicProfiles((prev) => {
      const filtered = prev.filter((p) => p.handle !== saved.handle);
      return saved.isPublic ? [saved, ...filtered] : filtered;
    });
  };

  const applyTemplate = (style: import('./data/gallery').Look) => {
    setDraft(prev => applyLook(prev,style));
    navigate('/studio');
    showToast(lang === 'ms' ? 'Templat digunakan pada draf' : 'Template applied to draft', 'success');
  };

  return (
    <div className="app-shell">
      {accountMenu&&<IdentityMenu user={currentUser} ms={lang==='ms'} done={u=>{signInResult.current?.(u);signInResult.current=null;openAccount(false)}}/>}
      {/* FLOATING GLASS PILL NAVBAR (Hidden on fullscreen /:handle profile routes!) */}
      {!isStandaloneProfileRoute && !isGallery && (
        <>
          <div className="floating-nav-wrap">
            <header className="floating-nav">
              <div className="topbar-left">
                <div className="brand-mark" onClick={() => navigate('/')} role="button" tabIndex={0}>
                  <span className="brand-halo-glyph" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <ellipse cx="12" cy="7" rx="8" ry="2.8" stroke="currentColor" strokeWidth="1.9" />
                      <path d="M7 19V11.5h5.2c2 0 3.2 1 3.2 2.6s-1.2 2.6-3.2 2.6H9.4V19H7Z" fill="currentColor" />
                      <circle cx="18.2" cy="17.8" r="2.1" fill="#3fb950" />
                    </svg>
                  </span>
                  <span>
                    rip<span className="brand-domain">.ilrksy.com</span>
                  </span>
                </div>

                <nav className="nav-links" aria-label="Main Navigation">
                  <button
                    className={`nav-btn ${cleanRoute === '' || cleanRoute === 'explore' ? 'active' : ''}`}
                    onClick={() => navigate('/')}
                  >
                    <Compass size={14} /> {t(lang, 'navExplore')}
                  </button>
                  <button className="nav-btn" onClick={() => navigate('/dashboard/templates')}>
                    <Layers size={14}/> {lang==='ms'?'Templat':'Templates'}
                  </button>
                  <button
                    className={`nav-btn ${cleanRoute === 'studio' ? 'active' : ''}`}
                    onClick={() => navigate('/studio')}
                  >
                    <Sliders size={14} /> {t(lang, 'navStudio')}
                  </button>
                  <button
                    className={`nav-btn ${cleanRoute === 'shop' || cleanRoute === 'borders' ? 'active' : ''}`}
                    onClick={() => navigate('/shop')}
                  >
                    <Sparkles size={14} /> {t(lang, 'navShop')}
                  </button>
                  <button
                    className={`nav-btn ${cleanRoute === 'plans' || cleanRoute === 'pricing' ? 'active' : ''}`}
                    onClick={() => navigate('/plans')}
                  >
                    <Crown size={14} /> {t(lang, 'navPlans')}
                  </button>
                </nav>
              </div>

              <div className="topbar-right">
                <button
                  className="btn btn-sm mono"
                  onClick={switchLanguage}
                  title="Switch Language"
                >
                  {lang.toUpperCase()}
                </button>

                <div className="dropdown-wrap">
                  <button
                    className="btn btn-sm"
                    onClick={() => setThemeMenuOpen((o) => !o)}
                    aria-label={lang==='ms'?'Tema':'Theme'}
                    aria-expanded={themeMenuOpen}
                  >
                    <Palette size={13} />
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {THEMES.find((x) => x.id === siteTheme)?.name.split(' ')[0]}
                      <ChevronDown size={12} />
                    </span>
                  </button>

                  {themeMenuOpen && (
                    <div className="dropdown-panel">
                      {THEMES.map((th) => (
                        <button
                          key={th.id}
                          className={`theme-option ${siteTheme === th.id ? 'active' : ''}`}
                          onClick={() => {
                            setSiteTheme(th.id);
                            setThemeMenuOpen(false);
                          }}
                        >
                          <span>{th.name}</span>
                          <span className="swatch-row">
                            {th.swatches.map((hex, i) => (
                              <span key={i} className="swatch-dot" style={{ background: hex }} />
                            ))}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {currentUser && (
                  <button className="wallet-chip" onClick={() => navigate('/shop')} title="RipCoins">
                    <Coins size={13} /> {(entitlement?.coins ?? 0).toLocaleString()}
                  </button>
                )}

                {currentUser ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <button className="btn btn-sm" onClick={()=>openAccount(true)}>Passkey</button>
                    <button className="user-pill" onClick={() => navigate('/studio')}>
                      <img
                        src={currentUser.photoURL || '/assets/avatar-ilrksy.jpg'}
                        alt={currentUser.displayName || 'User'}
                      />
                      <span>{currentUser.displayName?.split(' ')[0] || 'Studio'}</span>
                    </button>
                    <button
                      className="btn btn-ghost btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => signOutUser()}
                      title={t(lang, 'signOut')}
                    >
                      <LogOut size={14} />
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={handleSignIn}>
                    {t(lang, 'signIn')}
                  </button>
                )}
              </div>
            </header>
          </div>

          <nav className="mobile-nav-strip" aria-label="Mobile Navigation">
            <button
              className={`nav-btn ${cleanRoute === '' || cleanRoute === 'explore' ? 'active' : ''}`}
              onClick={() => navigate('/')}
            >
              <Compass size={13} /> {t(lang, 'navExplore')}
            </button>
            <button className="nav-btn" onClick={() => navigate('/dashboard/templates')}>
              <Layers size={13}/> {lang==='ms'?'Templat':'Templates'}
            </button>
            <button
              className={`nav-btn ${cleanRoute === 'studio' ? 'active' : ''}`}
              onClick={() => navigate('/studio')}
            >
              <Sliders size={13} /> Studio
            </button>
            <button
              className={`nav-btn ${cleanRoute === 'shop' ? 'active' : ''}`}
              onClick={() => navigate('/shop')}
            >
              <Sparkles size={13} /> {t(lang, 'navShop')}
            </button>
            <button
              className={`nav-btn ${cleanRoute === 'plans' ? 'active' : ''}`}
              onClick={() => navigate('/plans')}
            >
              <Crown size={13} /> {t(lang, 'navPlans')}
            </button>
          </nav>
        </>
      )}

      <main style={{ flex: 1 }}>
        {isGallery && <TemplateGallery key={currentUser?.uid || 'guest'}
          account={currentUser?.uid || 'guest'} draft={draft} lang={lang} navigate={navigate}
          changeLanguage={switchLanguage} apply={applyTemplate} />}
        {(cleanRoute === '' || cleanRoute === 'explore') && (
          <ExploreView
            templates={<Templates draft={draft} lang={lang} navigate={navigate} apply={applyTemplate}/>}
            profiles={publicProfiles}
            borders={borders}
            lang={lang}
            onNavigate={navigate}
            onClaimHandle={handleClaimHandle}
            onPickBorderShop={(borderId) => {
              setShopInitialBorder(borderId);
              navigate('/shop');
            }}
          />
        )}

        {cleanRoute === 'studio' && (
          <StudioView
            draft={draft}
            setDraft={setDraft}
            borders={borders}
            plans={plans}
            entitlement={entitlement}
            userProfiles={userProfiles}
            currentUser={currentUser}
            lang={lang}
            onNavigate={navigate}
            onRequireSignIn={handleSignIn}
            onSavedProfile={handleSavedProfile}
            onToast={showToast}
          />
        )}

        {(cleanRoute === 'shop' || cleanRoute === 'borders') && (
          <ShopView
            borders={borders}
            plans={plans}
            entitlement={entitlement}
            orders={orders}
            previewAvatarUrl={draft.avatarUrl || currentUser?.photoURL || '/assets/avatar-rez.jpg'}
            activeHandle={userProfiles[0]?.handle || draft.handle}
            initialBorderId={shopInitialBorder}
            currentUser={currentUser}
            lang={lang}
            onRequireSignIn={handleSignIn}
            onEntitlementUpdated={handleEntitlementUpdated}
            onEquipBorder={handleEquipBorder}
            onToast={showToast}
          />
        )}

        {(cleanRoute === 'plans' || cleanRoute === 'pricing') && (
          <PlansView
            plans={plans}
            entitlement={entitlement}
            currentUser={currentUser}
            lang={lang}
            onRequireSignIn={handleSignIn}
            onEntitlementUpdated={handleEntitlementUpdated}
            onToast={showToast}
          />
        )}

        {isStandaloneProfileRoute && (
          <>
            {profileLoading && !activeProfile && (
              <div className="profile-stage" data-theme="obsidian-noir" style={{ textAlign: 'center' }}>
                <div className="mono" style={{ color: 'var(--text-secondary)' }}>
                  rip.ilrksy.com/{cleanRoute}...
                </div>
              </div>
            )}
            {!profileLoading && profileNotFound && !activeProfile && (
              <div className="profile-stage" data-theme="obsidian-noir" style={{ textAlign: 'center' }}>
                <div style={{ maxWidth: 460, margin: '0 auto' }}>
                  <h1 className="mono" style={{ fontSize: '1.85rem', marginBottom: 10 }}>
                    rip.ilrksy.com/{cleanRoute}
                  </h1>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
                    {lang === 'ms'
                      ? 'Handle ini masih kosong dan tersedia untuk anda tuntut sekarang!'
                      : 'This handle is unclaimed and ready for you to make it yours!'}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                    <button className="btn btn-primary" onClick={() => handleClaimHandle(cleanRoute)}>
                      {lang === 'ms' ? `Tuntut /${cleanRoute}` : `Claim /${cleanRoute}`}
                    </button>
                    <button className="btn" onClick={() => navigate('/')}>
                      {lang === 'ms' ? 'Kembali' : 'Back Home'}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {activeProfile && (
              <ProfileView
                key={activeProfile.handle} profile={activeProfile}
                initialGuestbook={activeGuestbook}
                lang={lang}
                currentUser={currentUser}
                onNavigate={navigate}
                onRequireSignIn={handleSignIn}
                onToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {!isStandaloneProfileRoute && !isGallery && (
        <footer className="site-footer">
          <div className="site-footer-inner">
            <div className="mono">
              <strong>rip.ilrksy.com</strong> · {lang === 'ms' ? 'Identiti Profil .rip & GitHub' : 'Nocturnal .rip & GitHub Identity'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <button className="btn btn-ghost btn-sm mono" onClick={() => navigate('/rez')}>/rez</button>
              <button className="btn btn-ghost btn-sm mono" onClick={() => navigate('/ilrksy')}>/ilrksy</button>
              <button className="btn btn-ghost btn-sm mono" onClick={() => navigate('/kuro')}>/kuro</button>
              <button className="btn btn-ghost btn-sm mono" onClick={() => navigate('/nova')}>/nova</button>
              <button className="btn btn-sm" onClick={() => setDomainModalOpen(true)}>
                <Globe size={13} /> {lang === 'ms' ? 'Tetapan Domain' : 'Domain Setup'}
              </button>
            </div>
          </div>
        </footer>
      )}

      {domainModalOpen && (
        <ShareModal
          handle={userProfiles[0]?.handle || 'rez'}
          displayName={userProfiles[0]?.displayName || 'rez'}
          lang={lang}
          onClose={() => setDomainModalOpen(false)}
        />
      )}

      {toast && (
        <div className={`toast-banner ${toast.type}`} role="status">
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
};

export default App;
