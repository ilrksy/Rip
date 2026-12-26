import {mountIdentity} from "./api/identity.js";
import {mountMedia, throttle} from "./api/media.js";
import {mountCommunity} from "./api/community.js";
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: applicationDefault(),
        projectId: firebaseConfig.projectId,
      });

const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const adminAuth = getAuth(adminApp);

const RESERVED_HANDLES = new Set([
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
  'favicon.ico',
]);

const SEED_BORDERS = [
  {
    id: 'classic_ring',
    name: 'Minimal Graphite',
    nameMs: 'Grafit Minimal',
    description: 'Precision machined hairline ring crafted for clean GitHub-inspired profiles.',
    descriptionMs: 'Bingkai garis halus grafit yang kemas untuk profil bergaya GitHub.',
    rarity: 'common',
    priceCoins: 0,
    priceMyr: 0,
    includedInPlans: ['starter_free', 'plus_monthly', 'pro_creator', 'og_lifetime'],
    accentHex: '#94a3b8',
    sortOrder: 1,
  },
  {
    id: 'github_pulse',
    name: 'Commit Pulse',
    nameMs: 'Nadi Komit',
    description: 'Active emerald commit radar pulse orbiting your developer avatar.',
    descriptionMs: 'Gelombang radar zamrud berdenyut seperti graf sumbangan aktif.',
    rarity: 'common',
    priceCoins: 0,
    priceMyr: 0,
    includedInPlans: ['starter_free', 'plus_monthly', 'pro_creator', 'og_lifetime'],
    accentHex: '#3fb950',
    sortOrder: 2,
  },
  {
    id: 'obsidian_eclipse',
    name: 'Obsidian Eclipse',
    nameMs: 'Gerhana Obsidian',
    description: 'Rotating liquid-silver corona arc over volcanic matte black.',
    descriptionMs: 'Lengkungan korona perak cecair berpusing di atas kemasan obsidian gelap.',
    rarity: 'rare',
    priceCoins: 180,
    priceMyr: 8,
    includedInPlans: ['og_lifetime'],
    accentHex: '#e2e8f0',
    sortOrder: 3,
  },
  {
    id: 'frost_crystal',
    name: 'Arctic Prism',
    nameMs: 'Prisma Artik',
    description: 'Crystalline glacial facets with sweeping cyan light refraction.',
    descriptionMs: 'Permukaan kristal ais sian dengan kilauan biasan cahaya glasier.',
    rarity: 'rare',
    priceCoins: 240,
    priceMyr: 10,
    includedInPlans: ['og_lifetime'],
    accentHex: '#38bdf8',
    sortOrder: 4,
  },
  {
    id: 'emerald_circuit',
    name: 'Emerald PCB',
    nameMs: 'Litar Zamrud',
    description: 'Animated etched motherboard traces with pulsing solder nodes.',
    descriptionMs: 'Laluan litar papan induk beranimasi dengan nod zamrud bercahaya.',
    rarity: 'epic',
    priceCoins: 320,
    priceMyr: 14,
    includedInPlans: ['og_lifetime'],
    accentHex: '#2dd4bf',
    sortOrder: 5,
  },
  {
    id: 'octo_nova',
    name: 'GitHub Octo-Nova',
    nameMs: 'Nova Komit',
    description: 'Orbiting contribution square constellation glowing in emerald and sky.',
    descriptionMs: 'Gugusan petak komit GitHub mengorbit dalam cahaya zamrud dan biru langit.',
    rarity: 'epic',
    priceCoins: 360,
    priceMyr: 15,
    includedInPlans: ['og_lifetime'],
    accentHex: '#58a6ff',
    sortOrder: 6,
  },
  {
    id: 'amber_forge',
    name: 'Solar Corona',
    nameMs: 'Korona Suria',
    description: 'Molten brass halo ring radiating warm embers around your portrait.',
    descriptionMs: 'Gelang loyang emas cair dengan percikan bara hangat mengelilingi avatar.',
    rarity: 'epic',
    priceCoins: 380,
    priceMyr: 16,
    includedInPlans: ['og_lifetime'],
    accentHex: '#f59e0b',
    sortOrder: 7,
  },
  {
    id: 'sakura_drift',
    name: 'Sakura Atelier',
    nameMs: 'Kelopak Sakura',
    description: 'Delicate rose-gold orbital ring with drifting cherry blossom petals.',
    descriptionMs: 'Gelang emas mawar halus bersama kelopak sakura melayang perlahan.',
    rarity: 'epic',
    priceCoins: 420,
    priceMyr: 18,
    includedInPlans: ['og_lifetime'],
    accentHex: '#f472b6',
    sortOrder: 8,
  },
  {
    id: 'cyber_hud',
    name: 'Tactical HUD',
    nameMs: 'HUD Taktikal',
    description: 'Dual counter-rotating telemetry brackets with crosshair ticks.',
    descriptionMs: 'Kurungan telemetri dua lapisan berpusing bertentangan gaya radar.',
    rarity: 'epic',
    priceCoins: 480,
    priceMyr: 20,
    includedInPlans: ['og_lifetime'],
    accentHex: '#38bdf8',
    sortOrder: 9,
  },
  {
    id: 'liquid_chrome',
    name: 'Liquid Mercury',
    nameMs: 'Krom Cecair',
    description: 'High-polish liquid titanium bezel with continuous mirror reflections.',
    descriptionMs: 'Bingkai titanium berkilat tinggi dengan pantulan krom cecair berterusan.',
    rarity: 'legendary',
    priceCoins: 650,
    priceMyr: 28,
    includedInPlans: ['og_lifetime'],
    accentHex: '#f8fafc',
    sortOrder: 10,
  },
  {
    id: 'void_lightning',
    name: 'Plasma Arc',
    nameMs: 'Kilat Plasma',
    description: 'Crackling high-voltage cyan electric arcs orbiting the frame.',
    descriptionMs: 'Arka kilat plasma sian bervoltan tinggi mengelilingi bingkai avatar.',
    rarity: 'legendary',
    priceCoins: 680,
    priceMyr: 30,
    includedInPlans: ['og_lifetime'],
    accentHex: '#38bdf8',
    sortOrder: 11,
  },
  {
    id: 'crimson_oni',
    name: 'Crimson Katana',
    nameMs: 'Katana Merah',
    description: 'Twin razor-sharp crimson energy slash arcs with dynamic forged glint.',
    descriptionMs: 'Dua libasan tenaga merah tajam bersama kilauan tempaan beranimasi.',
    rarity: 'legendary',
    priceCoins: 720,
    priceMyr: 32,
    includedInPlans: ['og_lifetime'],
    accentHex: '#f43f5e',
    sortOrder: 12,
  },
  {
    id: 'cyber_wings',
    name: 'Seraph Mecha',
    nameMs: 'Sayap Sibernetik',
    description: 'Sculpted chrome-ice cybernetic wing fins flanking your portrait.',
    descriptionMs: 'Sayap sibernetik krom-ais berukiran tajam mengapit potret anda.',
    rarity: 'legendary',
    priceCoins: 760,
    priceMyr: 34,
    includedInPlans: ['og_lifetime'],
    accentHex: '#7dd3fc',
    sortOrder: 13,
  },
  {
    id: 'royal_laurel',
    name: "Founder's Laurel",
    nameMs: 'Kalungan Pengasas',
    description: 'Sculpted champagne-gold architectural laurels reserved for elite patrons.',
    descriptionMs: 'Kalungan emas eksklusif berukiran halus untuk pengasas & penyokong awal.',
    rarity: 'mythic',
    priceCoins: 890,
    priceMyr: 39,
    includedInPlans: ['og_lifetime'],
    accentHex: '#fbbf24',
    sortOrder: 14,
  },
  {
    id: 'angel_halo',
    name: 'Radiant Halo',
    nameMs: 'Halo Malaikat',
    description: 'Levitating 3D radiant golden-white halo crown with twinkling starlight.',
    descriptionMs: 'Gelang halo cahaya emas-putih terapung di atas avatar dengan kilauan bintang.',
    rarity: 'mythic',
    priceCoins: 950,
    priceMyr: 42,
    includedInPlans: ['pro_creator', 'og_lifetime'],
    accentHex: '#fef08a',
    sortOrder: 15,
  },
  {
    id: 'holo_prismatic',
    name: 'Iridescent Spectrum',
    nameMs: 'Spektrum Holografik',
    description: 'Fluid diamond-cut pearlescent prism shifting softly across sky, jade, and gold.',
    descriptionMs: 'Prisma mutiara potongan berlian beralun halus antara biru langit, jed dan emas.',
    rarity: 'mythic',
    priceCoins: 1100,
    priceMyr: 49,
    includedInPlans: ['pro_creator', 'og_lifetime'],
    accentHex: '#67e8f9',
    sortOrder: 16,
  },
];

const SEED_PLANS = [
  {
    id: 'starter_free',
    name: 'Starter',
    nameMs: 'Permulaan',
    badgeLabel: 'Percuma',
    badgeLabelEn: 'Free Forever',
    description: 'Essential GitHub-style biolink page under rip.ilrksy.com for creators & builders.',
    descriptionMs: 'Halaman profil bio bergaya GitHub di bawah rip.ilrksy.com untuk pembina & pencipta.',
    priceMonthlyMyr: 0,
    priceYearlyMyr: 0,
    isLifetime: false,
    borderDiscountPct: 0,
    bonusCoins: 0,
    maxLinks: 6,
    maxPinnedRepos: 2,
    customCssAllowed: false,
    unlocksAllBorders: false,
    includedBorders: ['classic_ring', 'github_pulse'],
    includedBadges: ['early_supporter'],
    featuresMs: [
      'URL profil rip.ilrksy.com/<nama>',
      '3 tema asas (GitHub Dark, Light, Obsidian)',
      'Hingga 6 pautan sosial & 2 kad Pinned Repo',
      '2 Avatar Border asas + Graf Aktiviti GitHub',
      'Pemain audio ambien terbina (2 trek)',
    ],
    featuresEn: [
      'Custom rip.ilrksy.com/<handle> profile URL',
      '3 core themes (GitHub Dark, Light, Obsidian)',
      'Up to 6 social links & 2 Pinned Repo cards',
      '2 starter Avatar Borders + GitHub Contribution Graph',
      'Built-in ambient audio player (2 synth tracks)',
    ],
    sortOrder: 1,
  },
  {
    id: 'plus_monthly',
    name: 'Plus',
    nameMs: 'Plus',
    badgeLabel: 'Fleksibel',
    badgeLabelEn: 'Flexible',
    description: 'Unlock all 8 curated themes, ambient VFX canvas, and boutique border discounts.',
    descriptionMs: 'Buka semua 8 tema eksklusif, kesan VFX latar belakang dan diskaun kedai bingkai.',
    priceMonthlyMyr: 12,
    priceYearlyMyr: 99,
    isLifetime: false,
    borderDiscountPct: 15,
    bonusCoins: 500,
    maxLinks: 20,
    maxPinnedRepos: 4,
    customCssAllowed: false,
    unlocksAllBorders: false,
    includedBorders: ['classic_ring', 'github_pulse'],
    includedBadges: ['early_supporter', 'plus_member'],
    featuresMs: [
      'Semua 8 tema + 3D Tilt & kawalan kabur kaca',
      'Import GitHub 1-klik + 4 kad Pinned Repo',
      '8 VFX Latar (Matrix, Constellation, Embers, Rain) & Kursor Sparkle',
      '500 RipCoins bonus + Diskaun 15% di Kedai Border',
      'Lencana eksklusif Plus pada profil anda',
    ],
    featuresEn: [
      'All 8 themes + 3D Tilt & glass blur sliders',
      '1-click GitHub Sync + 4 Pinned Repo cards',
      '8 Canvas VFX (Matrix, Constellation, Embers, Rain) & Sparkle Cursor',
      '500 bonus RipCoins + 15% off Avatar Border Boutique',
      'Exclusive Plus badge displayed on your profile',
    ],
    sortOrder: 2,
  },
  {
    id: 'pro_creator',
    name: 'Pro Creator',
    nameMs: 'Pro Pencipta',
    badgeLabel: 'Paling Popular',
    badgeLabelEn: 'Most Popular',
    description: 'Complete VFX studio with 4 layout engines, Custom CSS, analytics & 2 Mythic borders.',
    descriptionMs: 'Studio VFX penuh dengan 4 mod susun atur, Custom CSS, analitik & 2 bingkai Mythic.',
    priceMonthlyMyr: 29,
    priceYearlyMyr: 249,
    isLifetime: false,
    borderDiscountPct: 30,
    bonusCoins: 1500,
    maxLinks: 20,
    maxPinnedRepos: 6,
    customCssAllowed: true,
    unlocksAllBorders: false,
    includedBorders: ['classic_ring', 'github_pulse', 'angel_halo', 'holo_prismatic'],
    includedBadges: ['early_supporter', 'plus_member', 'pro_verified', 'developer'],
    featuresMs: [
      '4 susun atur (Centered Glass .rip, GitHub Bento, Terminal, Editorial)',
      'Custom CSS + Click-to-Enter + Audio URL + Overlay Grain/CRT',
      'Membuka 2 bingkai Mythic: Radiant Halo & Iridescent Spectrum',
      'Analitik klik pautan, CTR & papan pemuka prestasi',
      '1,500 RipCoins bonus + Diskaun 30% + Lencana Pro Verified',
    ],
    featuresEn: [
      '4 layout engines (Centered .rip Glass, GitHub Bento, Terminal, Editorial)',
      'Custom CSS + Click-to-Enter + Audio URL + Film Grain/CRT Overlay',
      'Includes 2 Mythic borders: Radiant Halo & Iridescent Spectrum',
      'Link click analytics, CTR tracking & performance metrics',
      '1,500 bonus RipCoins + 30% Boutique off + Pro Verified badge',
    ],
    sortOrder: 3,
  },
  {
    id: 'og_lifetime',
    name: 'OG Lifetime',
    nameMs: 'OG Seumur Hidup',
    badgeLabel: 'Edisi Terhad',
    badgeLabelEn: 'Limited Edition',
    description: 'One-time founder pass unlocking all 16 borders, short handles, and every Pro perk forever.',
    descriptionMs: 'Pas pengasas sekali bayar membuka SEMUA 16 bingkai premium, manfaat Pro & handle pendek kekal.',
    priceMonthlyMyr: 149,
    priceYearlyMyr: 149,
    isLifetime: true,
    borderDiscountPct: 100,
    bonusCoins: 3000,
    maxLinks: 20,
    maxPinnedRepos: 6,
    customCssAllowed: true,
    unlocksAllBorders: true,
    includedBorders: SEED_BORDERS.map((b) => b.id),
    includedBadges: ['early_supporter', 'plus_member', 'pro_verified', 'developer', 'og_founder', 'sponsor'],
    featuresMs: [
      'Bayaran sekali sahaja — akses kekal semua ciri Pro & VFX',
      'Buka SEMUA 16 Bingkai Avatar termasuk Radiant Halo & Founder\'s Laurel',
      'UID Rendah + Handle pendek 2-3 aksara & panduan rip.ilrksy.com',
      '3,000 RipCoins bonus + Lencana OG Founder & Sponsor',
      'Keutamaan ciri baharu & direktori pameran utama',
    ],
    featuresEn: [
      'Single one-time payment — lifetime access to all Pro & VFX tools',
      'Unlocks ALL 16 Avatar Borders including Radiant Halo & Founder\'s Laurel',
      'Low UID flex + 2–3 char handles & rip.ilrksy.com custom setup',
      '3,000 bonus RipCoins + OG Founder & Sponsor badges',
      'Priority placement in the community showcase directory',
    ],
    sortOrder: 4,
  },
];

const NOW_ISO = new Date().toISOString();

const SEED_PROFILES = [
  {
    handle: 'rez',
    ownerId: 'system_showcase',
    isPublic: true,
    uidNumber: 1,
    displayName: 'rez',
    tagline: 'systems architect & nocturnal interface craft',
    bio: 'building low-latency tools, monochrome glass interfaces & nocturnal audio spaces. shipping quietly at 2am.',
    readmeMarkdown:
      '### // rez@rip.ilrksy.com\n- crafting minimalist web tools, custom shaders & distributed systems\n- exploring Rust runtimes, WebAudio synths & tactile dark-mode typography\n- ping me on Discord or GitHub anytime',
    location: 'Kuala Lumpur, MY',
    company: '@ilrksy-labs',
    githubUsername: 'ilrksy',
    statusEmoji: '⌘',
    statusText: 'shipping v2 in obsidian mode',
    avatarUrl: '/assets/avatar-rez.jpg',
    bannerUrl: '/assets/banner-obsidian.jpg',
    avatarBorderId: 'angel_halo',
    themeId: 'obsidian-noir',
    layoutMode: 'centered_glass',
    cardOpacity: 74,
    cardBlur: 18,
    borderRadius: 20,
    fontFamily: 'jetbrains',
    usernameEffect: 'sparkle',
    bgEffect: 'stars',
    cursorEffect: 'sparkles',
    overlayEffect: 'grain',
    tiltEnabled: true,
    animatedTitle: true,
    enterScreenEnabled: true,
    enterScreenText: 'click anywhere to enter...',
    audioEnabled: true,
    audioTrackId: 'midnight_rain',
    audioTitle: 'Midnight Rain Protocol',
    audioArtist: 'rez // synth.01',
    audioUrl: '',
    badges: ['og_founder', 'pro_verified', 'developer', 'early_supporter'],
    skills: ['TypeScript', 'Rust', 'Go', 'Shaders', 'WebAudio', 'Linux'],
    links: [
      { id: 'l1', platform: 'github', label: 'GitHub', sublabel: '@ilrksy · 42 repos', url: 'https://github.com/ilrksy', clicks: 418 },
      { id: 'l2', platform: 'discord', label: 'Discord', sublabel: 'rez.rip · Online', url: 'https://discord.com', clicks: 312 },
      { id: 'l3', platform: 'spotify', label: 'Night Coding Mix', sublabel: 'Ambient Synth & Rhodes', url: 'https://open.spotify.com', clicks: 204 },
      { id: 'l4', platform: 'x', label: 'X / Twitter', sublabel: '@rez_builds', url: 'https://x.com', clicks: 179 },
      { id: 'l5', platform: 'website', label: 'rip.ilrksy.com', sublabel: 'Identity Platform', url: 'https://rip.ilrksy.com', clicks: 265 },
    ],
    pinnedRepos: [
      {
        name: 'rip-engine',
        description: 'Zero-bloat profile renderer with multi-theme CSS token compiler & WebAudio synth.',
        language: 'TypeScript',
        languageColor: '#3178c6',
        stars: 842,
        forks: 94,
        url: 'https://github.com/ilrksy',
      },
      {
        name: 'halo-frames',
        description: 'Procedural SVG animated avatar bezels & specular reflection shaders for modern profiles.',
        language: 'CSS',
        languageColor: '#563d7c',
        stars: 519,
        forks: 61,
        url: 'https://github.com/ilrksy',
      },
      {
        name: 'pulse-cli',
        description: 'Fast terminal telemetry monitor with GitHub-inspired contribution sparklines.',
        language: 'Rust',
        languageColor: '#dea584',
        stars: 374,
        forks: 28,
        url: 'https://github.com/ilrksy',
      },
      {
        name: 'mono-kit',
        description: 'Strict hairline UI primitives designed for nocturnal developer tooling.',
        language: 'Go',
        languageColor: '#00add8',
        stars: 291,
        forks: 35,
        url: 'https://github.com/ilrksy',
      },
    ],
    discordPresence: {
      enabled: true,
      username: 'rez',
      status: 'online',
      activity: 'Visual Studio Code',
      details: 'Editing AvatarFrame.tsx — rip.ilrksy.com',
    },
    contributionSeed: 4091,
    customCss: '',
    views: 4829,
    kudos: 612,
    totalClicks: 1378,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    handle: 'ilrksy',
    ownerId: 'system_showcase',
    isPublic: true,
    uidNumber: 2,
    displayName: 'ilrksy',
    tagline: 'founder of rip.ilrksy.com · full-stack & visual craft',
    bio: 'merancang pengalaman web berkualiti tinggi, sistem tema fleksibel, dan ekosistem identiti pembangun di rip.ilrksy.com.',
    readmeMarkdown:
      '### Selamat datang ke rip.ilrksy.com/ilrksy\n- Pengasas & arkitek utama ekosistem **rip.ilrksy.com**\n- Fokus pada reka bentuk antara muka ala GitHub + `.rip` yang laju, bersih dan fleksibel\n- Terbuka untuk kolaborasi sumber terbuka & projek kreatif',
    location: 'Malaysia',
    company: 'rip.ilrksy.com',
    githubUsername: 'ilrksy',
    statusEmoji: '✦',
    statusText: 'Membina bingkai avatar baharu',
    avatarUrl: '/assets/avatar-ilrksy.jpg',
    bannerUrl: '/assets/banner-kyoto.jpg',
    avatarBorderId: 'holo_prismatic',
    themeId: 'github-dark',
    layoutMode: 'github_bento',
    cardOpacity: 82,
    cardBlur: 16,
    borderRadius: 16,
    fontFamily: 'inter',
    usernameEffect: 'glow_ice',
    bgEffect: 'constellation',
    cursorEffect: 'ring',
    overlayEffect: 'vignette',
    tiltEnabled: true,
    animatedTitle: true,
    enterScreenEnabled: false,
    enterScreenText: 'click anywhere to enter rip.ilrksy.com/ilrksy',
    audioEnabled: true,
    audioTrackId: 'kyoto_rhodes',
    audioTitle: 'Kyoto Mist Rhodes',
    audioArtist: 'ilrksy studio',
    audioUrl: '',
    badges: ['og_founder', 'sponsor', 'pro_verified', 'developer'],
    skills: ['TypeScript', 'Node.js', 'React', 'Design Systems', 'Cloud Native', 'UI Motion'],
    links: [
      { id: 'i1', platform: 'github', label: 'GitHub — ilrksy', sublabel: 'Sumber Terbuka & Repositori', url: 'https://github.com/ilrksy', clicks: 612 },
      { id: 'i2', platform: 'website', label: 'rip.ilrksy.com', sublabel: 'Platform Identiti & Studio', url: 'https://rip.ilrksy.com', clicks: 509 },
      { id: 'i3', platform: 'discord', label: 'Komuniti Discord', sublabel: 'Sertai Pembangun & Pereka', url: 'https://discord.com', clicks: 388 },
      { id: 'i4', platform: 'youtube', label: 'Devlog & Showcase', sublabel: 'Video Reka Bentuk & Kod', url: 'https://youtube.com', clicks: 241 },
    ],
    pinnedRepos: [
      {
        name: 'rip.ilrksy.com',
        description: 'Platform halaman profil gaya GitHub + .rip dengan 8 tema, 16 bingkai avatar beranimasi & VFX masa nyata.',
        language: 'TypeScript',
        languageColor: '#3178c6',
        stars: 1240,
        forks: 148,
        url: 'https://github.com/ilrksy',
      },
      {
        name: 'theme-tokens-studio',
        description: 'Koleksi palet warna HSL mesra kontras tinggi untuk tema gelap dan terang.',
        language: 'CSS',
        languageColor: '#563d7c',
        stars: 685,
        forks: 77,
        url: 'https://github.com/ilrksy',
      },
    ],
    discordPresence: {
      enabled: true,
      username: 'ilrksy',
      status: 'online',
      activity: 'Designing Borders',
      details: 'Crafting Radiant Halo & Plasma Arc',
    },
    contributionSeed: 8821,
    customCss: '',
    views: 7415,
    kudos: 984,
    totalClicks: 1750,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    handle: 'nova',
    ownerId: 'system_showcase',
    isPublic: true,
    uidNumber: 3,
    displayName: 'nova.atelier',
    tagline: 'editorial product designer & typography curator',
    bio: 'collecting calm light-mode spaces, architectural grids, and quiet interactions. Tokyo / KL.',
    readmeMarkdown:
      '### Design Notes\n- Less ornamentation, sharper rhythm.\n- Working on editorial portfolios & tactile micro-interactions.',
    location: 'Tokyo / Kuala Lumpur',
    company: 'Studio Kanso',
    githubUsername: 'octocat',
    statusEmoji: '☀',
    statusText: 'open for Q1 art direction',
    avatarUrl: '/assets/avatar-nova.jpg',
    bannerUrl: '',
    avatarBorderId: 'royal_laurel',
    themeId: 'alabaster-editorial',
    layoutMode: 'editorial_split',
    cardOpacity: 94,
    cardBlur: 10,
    borderRadius: 18,
    fontFamily: 'serif',
    usernameEffect: 'shimmer',
    bgEffect: 'none',
    cursorEffect: 'ring',
    overlayEffect: 'grain',
    tiltEnabled: true,
    animatedTitle: false,
    enterScreenEnabled: false,
    enterScreenText: 'open nova.atelier',
    audioEnabled: true,
    audioTrackId: 'kyoto_rhodes',
    audioTitle: 'Warm Stone Afternoon',
    audioArtist: 'kanso tape',
    audioUrl: '',
    badges: ['pro_verified', 'early_supporter', 'sponsor'],
    skills: ['Editorial UI', 'Typography', 'Figma', 'CSS Architecture', 'Brand Systems'],
    links: [
      { id: 'n1', platform: 'website', label: 'Portfolio Archive', sublabel: 'Selected Works 2024–2026', url: 'https://rip.ilrksy.com/nova', clicks: 294 },
      { id: 'n2', platform: 'instagram', label: 'Visual Journal', sublabel: '@nova.atelier', url: 'https://instagram.com', clicks: 412 },
      { id: 'n3', platform: 'github', label: 'Design Tokens', sublabel: 'Open CSS Systems', url: 'https://github.com', clicks: 167 },
    ],
    pinnedRepos: [
      {
        name: 'alabaster-type-scale',
        description: 'Optical-sized editorial typography tokens pairing Newsreader with Inter.',
        language: 'CSS',
        languageColor: '#563d7c',
        stars: 432,
        forks: 39,
        url: 'https://github.com',
      },
      {
        name: 'kanso-grid',
        description: 'Swiss-inspired layout ratios for quiet portfolio showcases.',
        language: 'TypeScript',
        languageColor: '#3178c6',
        stars: 289,
        forks: 22,
        url: 'https://github.com',
      },
    ],
    discordPresence: {
      enabled: true,
      username: 'nova.atelier',
      status: 'idle',
      activity: 'Figma',
      details: 'Refining Alabaster theme tokens',
    },
    contributionSeed: 2104,
    customCss: '',
    views: 3190,
    kudos: 447,
    totalClicks: 873,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    handle: 'kuro',
    ownerId: 'system_showcase',
    isPublic: true,
    uidNumber: 4,
    displayName: 'kuro_sh',
    tagline: 'security researcher & kernel tinkerer',
    bio: 'root@rip.ilrksy.com:~$ auditing smart contracts, writing eBPF tracers, living inside tmux & neovim.',
    readmeMarkdown:
      '```bash\n$ whoami\nkuro_sh — systems & security engineer\n$ ls ./focus\nebpf/  rust-net/  zero-trust/\n```',
    location: 'Singapore',
    company: '0xKuro Sec',
    githubUsername: 'torvalds',
    statusEmoji: '>_',
    statusText: 'compiling kernel module',
    avatarUrl: '/assets/avatar-rez.jpg',
    bannerUrl: '',
    avatarBorderId: 'void_lightning',
    themeId: 'terminal-matrix',
    layoutMode: 'terminal_cli',
    cardOpacity: 86,
    cardBlur: 12,
    borderRadius: 12,
    fontFamily: 'jetbrains',
    usernameEffect: 'glitch',
    bgEffect: 'matrix',
    cursorEffect: 'crosshair',
    overlayEffect: 'scanlines',
    tiltEnabled: true,
    animatedTitle: true,
    enterScreenEnabled: true,
    enterScreenText: '[ PRESS TO INITIALIZE SESSION // rip.ilrksy.com/kuro ]',
    audioEnabled: true,
    audioTrackId: 'terminal_pulse',
    audioTitle: '0x0F Terminal Lo-Fi',
    audioArtist: 'kuro.sh',
    audioUrl: '',
    badges: ['developer', 'pro_verified', 'early_supporter'],
    skills: ['C', 'Rust', 'eBPF', 'Linux Kernel', 'Neovim', 'Cryptography'],
    links: [
      { id: 'k1', platform: 'github', label: 'GitHub', sublabel: 'Security Advisories & Tools', url: 'https://github.com', clicks: 310 },
      { id: 'k2', platform: 'telegram', label: 'PGP / Telegram', sublabel: '@kuro_sh', url: 'https://telegram.org', clicks: 190 },
      { id: 'k3', platform: 'x', label: 'Research Feed', sublabel: '@kuro_sec', url: 'https://x.com', clicks: 225 },
    ],
    pinnedRepos: [
      {
        name: 'ebpf-sentinel',
        description: 'Lightweight syscall anomaly monitor written in Rust & Aya.',
        language: 'Rust',
        languageColor: '#dea584',
        stars: 920,
        forks: 112,
        url: 'https://github.com',
      },
      {
        name: 'nvim-obsidian',
        description: 'Minimal phosphor emerald colorscheme for Neovim & tmux.',
        language: 'Lua',
        languageColor: '#000080',
        stars: 410,
        forks: 46,
        url: 'https://github.com',
      },
    ],
    discordPresence: {
      enabled: true,
      username: 'kuro_sh',
      status: 'dnd',
      activity: 'Neovim',
      details: 'tracer.rs [241 lines]',
    },
    contributionSeed: 6390,
    customCss: '',
    views: 2860,
    kudos: 391,
    totalClicks: 725,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

const templates = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/data/templates.json'), 'utf8'));

async function seedTemplates() {
  for (const [i, template] of templates.entries()) {
    if (template.id === 'rez') continue;
    const ref = db.collection('profiles').doc(template.id);
    if ((await ref.get()).exists) continue;
    const base = SEED_PROFILES.find(p => p.handle === ({'777':'nova',kev:'ilrksy',fe4r:'kuro'}[template.id] || 'rez'));
    const bio = { '777': 'Chasing the last light.', kev: 'Building tools for the open web.', fe4r: 'signal found // access granted' }[template.id];
    try {
      await ref.create({
        ...base, ...template.style, handle: template.id, displayName: template.id,
        uidNumber: 700 + i, tagline: template.name, bio, readmeMarkdown: bio,
        avatarUrl: '/assets/avatar-' + template.avatar + '.jpg',
        bannerUrl: '/assets/banner-' + template.image + '.jpg',
        enterScreenEnabled: true, enterScreenText: 'enter /' + template.id,
        discordPresence: {enabled: false}, githubUsername: '', pinnedRepos: [],
        views: 0, kudos: 0, totalClicks: 0, audioEnabled: false,
        links: [{id:'home',platform:'website',label:'Rip',url:'https://rip.ilrksy.com'}]
      });
    } catch (error) {
      if (error.code !== 6) throw error; // Another instance created this handle.
    }
  }
}

const SEED_GUESTBOOK = [
  {
    id: 'gb_seed_1',
    handle: 'rez',
    authorId: 'system_showcase',
    authorName: 'ilrksy',
    authorAvatar: '/assets/avatar-ilrksy.jpg',
    message: 'Bingkai Halo Malaikat + kad kaca 3D ni memang padu gila!',
    createdAt: NOW_ISO,
  },
  {
    id: 'gb_seed_2',
    handle: 'rez',
    authorId: 'system_showcase',
    authorName: 'nova.atelier',
    authorAvatar: '/assets/avatar-nova.jpg',
    message: 'Cleanest click-to-enter synth vibe on rip.ilrksy.com.',
    createdAt: NOW_ISO,
  },
  {
    id: 'gb_seed_3',
    handle: 'ilrksy',
    authorId: 'system_showcase',
    authorName: 'rez',
    authorAvatar: '/assets/avatar-rez.jpg',
    message: 'Welcome to rip.ilrksy.com — claim handle awal sebelum habis!',
    createdAt: NOW_ISO,
  },
];

const PROMO_CODES = {
  ILRKSY2026: { coins: 1000, label: 'Promo Pelancaran ILRKSY2026' },
  HALORIP: { coins: 750, label: 'Kod Komuniti HALORIP' },
  GITHUB: { coins: 500, label: 'Bonus Pembangun GITHUB' },
};

let seededPromise = null;

async function ensureSeeded() {
  if (seededPromise) return seededPromise;
  seededPromise = (async () => {
    try {
      // Sync catalog borders (16) and plans (4) cleanly so v2 additions appear immediately
      const checkNewBorder = await db.collection('borders').doc('angel_halo').get();
      if (!checkNewBorder.exists) {
        const batch = db.batch();
        for (const border of SEED_BORDERS) {
          batch.set(db.collection('borders').doc(border.id), border);
        }
        for (const plan of SEED_PLANS) {
          batch.set(db.collection('plans').doc(plan.id), plan);
        }
        await batch.commit();
      }

      // Sync system_showcase profiles with v2 VFX defaults while preserving live views/kudos/totalClicks
      const rezSnap = await db.collection('profiles').doc('rez').get();
      if (!rezSnap.exists || rezSnap.data().layoutMode !== 'centered_glass' || !rezSnap.data().uidNumber) {
        const batch = db.batch();
        for (const profile of SEED_PROFILES) {
          const ref = db.collection('profiles').doc(profile.handle);
          const cur = await ref.get();
          if (!cur.exists) {
            batch.set(ref, profile);
          } else if (cur.data().ownerId === 'system_showcase') {
            batch.set(ref, {
              ...profile,
              views: cur.data().views ?? profile.views,
              kudos: cur.data().kudos ?? profile.kudos,
              totalClicks: cur.data().totalClicks ?? profile.totalClicks,
            });
          }
        }
        for (const entry of SEED_GUESTBOOK) {
          const { id, ...rest } = entry;
          const gbRef = db.collection('profiles').doc(rest.handle).collection('guestbook').doc(id);
          const curGb = await gbRef.get();
          if (!curGb.exists) {
            batch.set(gbRef, { ...rest, createdAt: FieldValue.serverTimestamp() });
          }
        }
        await batch.commit();
      }
      await seedTemplates();
    } catch (err) {
      seededPromise = null;
      console.error('Seed check error:', err);
      throw err;
    }
  })();
  return seededPromise;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function defaultEntitlement(uid) {
  return {
    ownerId: uid,
    coins: 500,
    planId: 'starter_free',
    billingCycle: 'monthly',
    ownedBorderIds: ['classic_ring', 'github_pulse'],
    unlockedBadges: ['early_supporter'],
    redeemedPromos: [],
    updatedAt: new Date().toISOString(),
  };
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing token' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

const app = express();
app.use(express.json({ limit: '1mb' }));
mountMedia(app);
mountIdentity(app,db,adminAuth,requireAuth);
mountCommunity(app,db,requireAuth);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'rip.ilrksy.com', timestamp: new Date().toISOString() });
});

app.get('/api/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [bordersSnap, plansSnap, profilesSnap] = await Promise.all([
      db.collection('borders').orderBy('sortOrder', 'asc').get(),
      db.collection('plans').orderBy('sortOrder', 'asc').get(),
      db.collection('profiles').where('isPublic', '==', true).limit(36).get(),
    ]);

    const borders = bordersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const plans = plansSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const profiles = profilesSnap.docs
      .map((d) => ({ handle: d.id, ...d.data() }))
      .sort((a, b) => (b.views || 0) - (a.views || 0));

    res.json({ borders, plans, profiles });
  } catch (err) {
    console.error('GET /api/bootstrap error:', err);
    res.status(500).json({ error: 'Failed to load catalog data' });
  }
});

app.get('/api/profiles', async (req, res) => {
  try {
    await ensureSeeded();
    const q = String(req.query.q || '').trim().toLowerCase();
    const theme = String(req.query.theme || '').trim();
    const snap = await db.collection('profiles').where('isPublic', '==', true).limit(50).get();
    let profiles = snap.docs.map((d) => ({ handle: d.id, ...d.data() }));
    if (q) {
      profiles = profiles.filter(
        (p) =>
          p.handle?.toLowerCase().includes(q) ||
          p.displayName?.toLowerCase().includes(q) ||
          p.tagline?.toLowerCase().includes(q) ||
          (p.skills || []).some((s) => String(s).toLowerCase().includes(q))
      );
    }
    if (theme && theme !== 'all') {
      profiles = profiles.filter((p) => p.themeId === theme);
    }
    profiles.sort((a, b) => (b.views || 0) - (a.views || 0));
    res.json({ profiles });
  } catch (err) {
    console.error('GET /api/profiles error:', err);
    res.status(500).json({ error: 'Failed to load profiles' });
  }
});

app.get('/api/profiles/:handle', async (req, res) => {
  try {
    await ensureSeeded();
    const handle = String(req.params.handle || '').trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,24}$/.test(handle)) {
      return res.status(400).json({ error: 'Invalid profile handle' });
    }
    const ref = db.collection('profiles').doc(handle);
    const snap = await ref.get();
    if (!snap.exists) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    const profile = snap.data();
    if (!profile.isPublic) {
      const header = req.headers.authorization || '';
      let isOwner = false;
      if (header.startsWith('Bearer ')) {
        try {
          const decoded = await adminAuth.verifyIdToken(header.slice(7).trim());
          isOwner = decoded.uid === profile.ownerId;
        } catch {
          isOwner = false;
        }
      }
      if (!isOwner) {
        return res.status(404).json({ error: 'Profile is private' });
      }
    }

    const skipView = req.query.preview === '1';
    let views = profile.views || 0;
    if (!skipView && profile.isPublic) {
      await ref.update({ views: FieldValue.increment(1) });
      views += 1;
    }

    const gbSnap = await db
      .collection('profiles')
      .doc(handle)
      .collection('guestbook')
      .orderBy('createdAt', 'desc')
      .limit(30)
      .get();
    const guestbook = gbSnap.docs.map((d) => {
      const data = d.data();
      const createdAt =
        data.createdAt && typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate().toISOString()
          : String(data.createdAt || '');
      return { id: d.id, ...data, createdAt };
    });

    res.json({ profile: { ...profile, handle, views }, guestbook });
  } catch (err) {
    console.error('GET /api/profiles/:handle error:', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

app.post('/api/profiles/:handle/kudos', throttle(12), async (req, res) => {
  try {
    const handle = String(req.params.handle || '').trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,24}$/.test(handle)) {
      return res.status(400).json({ error: 'Invalid handle' });
    }
    const ref = db.collection('profiles').doc(handle);
    const snap = await ref.get();
    if (!snap.exists || !snap.data().isPublic) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    await ref.update({ kudos: FieldValue.increment(1) });
    res.json({ kudos: (snap.data().kudos || 0) + 1 });
  } catch (err) {
    console.error('POST kudos error:', err);
    res.status(500).json({ error: 'Failed to send kudos' });
  }
});

app.post('/api/profiles/:handle/click', async (req, res) => {
  try {
    const handle = String(req.params.handle || '').trim().toLowerCase();
    const linkId = String(req.body?.linkId || '').trim();
    if (!/^[a-z0-9_-]{2,24}$/.test(handle) || !/^[a-zA-Z0-9_-]{1,32}$/.test(linkId)) {
      return res.status(400).json({ error: 'Invalid request' });
    }
    const ref = db.collection('profiles').doc(handle);
    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists || !snap.data().isPublic) return null;
      const data = snap.data();
      const links = Array.isArray(data.links) ? data.links : [];
      const existsLink = links.some((l) => l && l.id === linkId);
      if (!existsLink) return { totalClicks: data.totalClicks || 0 };
      const totalClicks = (Number(data.totalClicks) || 0) + 1;
      const linkClicks = { ...(data.linkClicks || {}) };
      linkClicks[linkId] = (Number(linkClicks[linkId]) || 0) + 1;
      tx.update(ref, { linkClicks, totalClicks });
      return { totalClicks, linkClicks };
    });
    if (!updated) return res.status(404).json({ error: 'Profile not found' });
    res.json(updated);
  } catch (err) {
    console.error('POST click error:', err);
    res.status(500).json({ error: 'Failed to record link click' });
  }
});

app.post('/api/account/init', requireAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const uid = req.user.uid;
    const entRef = db.collection('entitlements').doc(uid);
    let entitlement;

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(entRef);
      if (!snap.exists) {
        entitlement = defaultEntitlement(uid);
        tx.set(entRef, entitlement);
        const welcomeOrderRef = db.collection('orders').doc();
        tx.set(welcomeOrderRef, {
          ownerId: uid,
          kind: 'welcome_bonus',
          itemId: 'welcome_coins',
          itemName: 'Bonus Selamat Datang (500 RipCoins)',
          coinsDelta: 500,
          amountMyr: 0,
          status: 'completed',
          createdAt: new Date().toISOString(),
        });
      } else {
        entitlement = snap.data();
      }
    });

    const [ordersSnap, userProfilesSnap] = await Promise.all([
      db.collection('orders').where('ownerId', '==', uid).limit(25).get(),
      db.collection('profiles').where('ownerId', '==', uid).limit(10).get(),
    ]);

    const orders = ordersSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const userProfiles = userProfilesSnap.docs.map((d) => ({ handle: d.id, ...d.data() }));

    res.json({ entitlement, orders, userProfiles });
  } catch (err) {
    console.error('POST /api/account/init error:', err);
    res.status(500).json({ error: 'Failed to initialize account' });
  }
});

app.post('/api/shop/purchase', requireAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const uid = req.user.uid;
    const borderId = String(req.body?.borderId || '').trim();
    const equipHandle = String(req.body?.equipHandle || '').trim().toLowerCase();

    if (!borderId || !/^[a-z0-9_-]{2,48}$/.test(borderId)) {
      return res.status(400).json({ error: 'Invalid avatar border ID' });
    }

    const borderRef = db.collection('borders').doc(borderId);
    const entRef = db.collection('entitlements').doc(uid);

    const result = await db.runTransaction(async (tx) => {
      const [borderSnap, entSnap] = await Promise.all([tx.get(borderRef), tx.get(entRef)]);
      if (!borderSnap.exists) {
        throw Object.assign(new Error('Avatar border not found'), { status: 404 });
      }
      const border = borderSnap.data();
      const ent = entSnap.exists ? entSnap.data() : defaultEntitlement(uid);

      if (ent.ownedBorderIds.includes(borderId)) {
        throw Object.assign(new Error('Anda sudah memiliki bingkai avatar ini.'), { status: 409 });
      }

      const planSnap = await tx.get(db.collection('plans').doc(ent.planId || 'starter_free'));
      const plan = planSnap.exists ? planSnap.data() : { borderDiscountPct: 0, unlocksAllBorders: false };

      const includedFree =
        Boolean(plan.unlocksAllBorders) ||
        (Array.isArray(border.includedInPlans) && border.includedInPlans.includes(ent.planId));

      const discountPct = Number(plan.borderDiscountPct || 0);
      const effectiveCost = includedFree
        ? 0
        : Math.max(0, Math.round(Number(border.priceCoins || 0) * (1 - discountPct / 100)));

      if ((ent.coins || 0) < effectiveCost) {
        throw Object.assign(
          new Error(`RipCoins tidak mencukupi. Diperlukan ${effectiveCost} RipCoins.`),
          { status: 402 }
        );
      }

      const now = new Date().toISOString();
      const nextEnt = {
        ...ent,
        coins: (ent.coins || 0) - effectiveCost,
        ownedBorderIds: [...ent.ownedBorderIds, borderId],
        updatedAt: now,
      };
      tx.set(entRef, nextEnt);

      const orderRef = db.collection('orders').doc();
      const order = {
        ownerId: uid,
        kind: 'border_purchase',
        itemId: borderId,
        itemName: border.name,
        coinsDelta: -effectiveCost,
        amountMyr: includedFree ? 0 : Number(border.priceMyr || 0),
        status: 'completed',
        createdAt: now,
      };
      tx.set(orderRef, order);

      if (equipHandle && /^[a-z0-9_-]{2,24}$/.test(equipHandle)) {
        const profRef = db.collection('profiles').doc(equipHandle);
        const profSnap = await tx.get(profRef);
        if (profSnap.exists && profSnap.data().ownerId === uid) {
          tx.update(profRef, { avatarBorderId: borderId, updatedAt: now });
        }
      }

      return { entitlement: nextEnt, order: { id: orderRef.id, ...order } };
    });

    res.json(result);
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('POST /api/shop/purchase error:', err);
    res.status(status).json({ error: err.message || 'Purchase failed' });
  }
});

app.post('/api/subscriptions/activate', requireAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const uid = req.user.uid;
    const planId = String(req.body?.planId || '').trim();
    const billingCycle = req.body?.billingCycle === 'yearly' ? 'yearly' : 'monthly';

    if (!planId || !/^[a-z0-9_-]{2,32}$/.test(planId)) {
      return res.status(400).json({ error: 'Invalid subscription plan ID' });
    }

    const planRef = db.collection('plans').doc(planId);
    const entRef = db.collection('entitlements').doc(uid);

    const result = await db.runTransaction(async (tx) => {
      const [planSnap, entSnap] = await Promise.all([tx.get(planRef), tx.get(entRef)]);
      if (!planSnap.exists) {
        throw Object.assign(new Error('Plan tidak dijumpai'), { status: 404 });
      }
      const plan = planSnap.data();
      const ent = entSnap.exists ? entSnap.data() : defaultEntitlement(uid);

      const isUpgrade = ent.planId !== planId;
      const bonusCoins = isUpgrade ? Number(plan.bonusCoins || 0) : 0;

      const ownedBorderSet = new Set(ent.ownedBorderIds || ['classic_ring', 'github_pulse']);
      if (plan.unlocksAllBorders) {
        for (const b of SEED_BORDERS) ownedBorderSet.add(b.id);
      } else if (Array.isArray(plan.includedBorders)) {
        for (const bid of plan.includedBorders) ownedBorderSet.add(bid);
      }

      const badgeSet = new Set(ent.unlockedBadges || ['early_supporter']);
      if (Array.isArray(plan.includedBadges)) {
        for (const bg of plan.includedBadges) badgeSet.add(bg);
      }

      const now = new Date().toISOString();
      const effectiveCycle = plan.isLifetime ? 'lifetime' : billingCycle;
      const amountMyr = plan.isLifetime
        ? Number(plan.priceMonthlyMyr || 0)
        : billingCycle === 'yearly'
          ? Number(plan.priceYearlyMyr || 0)
          : Number(plan.priceMonthlyMyr || 0);

      const nextEnt = {
        ...ent,
        planId,
        billingCycle: effectiveCycle,
        coins: (ent.coins || 0) + bonusCoins,
        ownedBorderIds: Array.from(ownedBorderSet),
        unlockedBadges: Array.from(badgeSet),
        updatedAt: now,
      };
      tx.set(entRef, nextEnt);

      const orderRef = db.collection('orders').doc();
      const order = {
        ownerId: uid,
        kind: 'subscription',
        itemId: planId,
        itemName: `Pelan ${plan.name} (${effectiveCycle})`,
        coinsDelta: bonusCoins,
        amountMyr,
        status: 'active',
        createdAt: now,
      };
      tx.set(orderRef, order);

      return { entitlement: nextEnt, order: { id: orderRef.id, ...order } };
    });

    res.json(result);
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('POST /api/subscriptions/activate error:', err);
    res.status(status).json({ error: err.message || 'Subscription activation failed' });
  }
});

app.post('/api/wallet/redeem', requireAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const uid = req.user.uid;
    const mode = req.body?.mode === 'demo_topup' ? 'demo_topup' : 'promo';
    const rawCode = String(req.body?.code || '').trim().toUpperCase();
    const entRef = db.collection('entitlements').doc(uid);

    const result = await db.runTransaction(async (tx) => {
      const entSnap = await tx.get(entRef);
      const ent = entSnap.exists ? entSnap.data() : defaultEntitlement(uid);
      const now = new Date().toISOString();

      if (mode === 'demo_topup') {
        if ((ent.coins || 0) >= 15000) {
          throw Object.assign(new Error('Baki maksimum demo (15,000 RipCoins) telah dicapai.'), {
            status: 400,
          });
        }
        const nextEnt = {
          ...ent,
          coins: (ent.coins || 0) + 500,
          updatedAt: now,
        };
        tx.set(entRef, nextEnt);
        const orderRef = db.collection('orders').doc();
        const order = {
          ownerId: uid,
          kind: 'wallet_topup',
          itemId: 'topup_500',
          itemName: 'Tambah Nilai 500 RipCoins',
          coinsDelta: 500,
          amountMyr: 10,
          status: 'completed',
          createdAt: now,
        };
        tx.set(orderRef, order);
        return { entitlement: nextEnt, order: { id: orderRef.id, ...order } };
      }

      const promo = PROMO_CODES[rawCode];
      if (!promo) {
        throw Object.assign(
          new Error('Kod promo tidak sah. Cuba ILRKSY2026, HALORIP atau GITHUB.'),
          { status: 400 }
        );
      }
      const redeemed = Array.isArray(ent.redeemedPromos) ? ent.redeemedPromos : [];
      if (redeemed.includes(rawCode)) {
        throw Object.assign(new Error(`Kod ${rawCode} telah pun ditebus sebelum ini.`), { status: 409 });
      }
      const nextEnt = {
        ...ent,
        coins: (ent.coins || 0) + promo.coins,
        redeemedPromos: [...redeemed, rawCode],
        updatedAt: now,
      };
      tx.set(entRef, nextEnt);

      const orderRef = db.collection('orders').doc();
      const order = {
        ownerId: uid,
        kind: 'promo_redeem',
        itemId: rawCode,
        itemName: promo.label,
        coinsDelta: promo.coins,
        amountMyr: 0,
        status: 'completed',
        createdAt: now,
      };
      tx.set(orderRef, order);
      return { entitlement: nextEnt, order: { id: orderRef.id, ...order } };
    });

    res.json(result);
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('POST /api/wallet/redeem error:', err);
    res.status(status).json({ error: err.message || 'Redemption failed' });
  }
});

const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  Rust: '#dea584',
  Go: '#00add8',
  CSS: '#563d7c',
  HTML: '#e34c26',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  Swift: '#f05138',
  Kotlin: '#a97bff',
  Shell: '#89e051',
  Vue: '#41b883',
  Svelte: '#ff3e00',
};

app.get('/api/github/:username', async (req, res) => {
  try {
    const username = String(req.params.username || '').trim();
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(username)) {
      return res.status(400).json({ error: 'Nama pengguna GitHub tidak sah' });
    }
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'rip-ilrksy-profile-importer',
    };
    const [userResp, reposResp] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=stars&per_page=6`,
        { headers }
      ),
    ]);

    if (!userResp.ok) {
      return res.status(userResp.status === 404 ? 404 : 502).json({
        error: userResp.status === 404 ? 'Akaun GitHub tidak dijumpai' : 'GitHub API sibuk buat sementara',
      });
    }

    const userJson = await userResp.json();
    const reposJson = reposResp.ok ? await reposResp.json() : [];
    const pinnedRepos = (Array.isArray(reposJson) ? reposJson : [])
      .filter((r) => !r.fork)
      .slice(0, 4)
      .map((r) => ({
        name: String(r.name || '').slice(0, 60),
        description: String(r.description || 'Repository on GitHub').slice(0, 140),
        language: String(r.language || 'Code').slice(0, 24),
        languageColor: LANG_COLORS[r.language] || '#58a6ff',
        stars: Number(r.stargazers_count || 0),
        forks: Number(r.forks_count || 0),
        url: String(r.html_url || `https://github.com/${username}`),
      }));

    const langSet = new Set(pinnedRepos.map((r) => r.language).filter(Boolean));
    res.json({
      displayName: userJson.name || userJson.login,
      bio: userJson.bio || '',
      avatarUrl: userJson.avatar_url || '',
      location: userJson.location || '',
      company: userJson.company || '',
      githubUsername: userJson.login,
      followers: userJson.followers || 0,
      publicRepos: userJson.public_repos || 0,
      pinnedRepos,
      skills: Array.from(langSet).slice(0, 8),
      blog: userJson.blog || '',
      htmlUrl: userJson.html_url || `https://github.com/${username}`,
    });
  } catch (err) {
    console.error('GET /api/github/:username error:', err);
    res.status(502).json({ error: 'Gagal menghubungi GitHub API' });
  }
});

const publicDir = path.join(__dirname, 'public');
const distDir = path.join(__dirname, 'dist');
app.use('/assets', express.static(path.join(publicDir, 'assets'), { maxAge: '7d' }));
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
}

app.get('*', async (req, res) => {
  const indexPath = fs.existsSync(path.join(distDir, 'index.html'))
    ? path.join(distDir, 'index.html')
    : path.join(__dirname, 'index.html');

  let html = fs.readFileSync(indexPath, 'utf8');
  const cleanPath = req.path.replace(/^\/+|\/+$/g, '').toLowerCase();

  if (cleanPath && !cleanPath.includes('/') && !RESERVED_HANDLES.has(cleanPath) && /^[a-z0-9_-]{2,24}$/.test(cleanPath)) {
    try {
      await ensureSeeded();
      const snap = await db.collection('profiles').doc(cleanPath).get();
      if (snap.exists && snap.data().isPublic) {
        const p = snap.data();
        const title = `${p.displayName || cleanPath} — rip.ilrksy.com/${cleanPath}`;
        const desc = p.tagline || p.bio || `Lihat profil ${cleanPath} di rip.ilrksy.com`;
        html = html
          .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
          .replace(
            /<meta property="og:title" content=".*?" \/>/,
            `<meta property="og:title" content="${escapeHtml(title)}" />`
          )
          .replace(
            /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/,
            `<meta name="description" content="${escapeHtml(desc)}" />`
          );
      }
    } catch {
      // keep default html
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

const PORT = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(PORT, host, () => {
  console.log(`rip.ilrksy.com listening on http://localhost:${PORT}`);
});
