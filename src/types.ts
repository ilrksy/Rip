export type Language = 'ms' | 'en';

export type ThemeId =
  | 'github-dark'
  | 'github-light'
  | 'obsidian-noir'
  | 'terminal-matrix'
  | 'nord-frost'
  | 'amber-forge'
  | 'alabaster-editorial'
  | 'sakura-paper';

export type LayoutMode = 'centered_glass' | 'github_bento' | 'terminal_cli' | 'editorial_split';
export type FontFamilyId = 'inter' | 'jetbrains' | 'space' | 'serif';
export type UsernameEffectId = 'none' | 'sparkle' | 'shimmer' | 'typewriter' | 'glitch' | 'glow_ice' | 'rainbow';
export type BgEffectId = 'none' | 'stars' | 'snow' | 'rain' | 'fireflies' | 'embers' | 'matrix' | 'constellation';
export type CursorEffectId = 'none' | 'ring' | 'sparkles' | 'trail' | 'crosshair';
export type OverlayEffectId = 'none' | 'grain' | 'scanlines' | 'vignette' | 'aurora' | 'light_leak' | 'silver';

export interface ProfileLink {
  id: string;
  platform: string;
  label: string;
  sublabel?: string;
  url: string;
  clicks?: number;
}

export interface PinnedRepo {
  name: string;
  description: string;
  language: string;
  languageColor: string;
  stars: number;
  forks: number;
  url: string;
}

export interface DiscordPresence {
  enabled: boolean;
  username: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  activity: string;
  details: string;
}

export interface ProfileDoc {
  story?: string;
  handle: string;
  ownerId: string;
  isPublic: boolean;
  uidNumber?: number;
  displayName: string;
  tagline: string;
  bio: string;
  readmeMarkdown: string;
  location: string;
  company: string;
  githubUsername: string;
  statusEmoji: string;
  statusText: string;
  avatarUrl: string;
  bannerUrl: string;
  avatarBorderId: string;
  themeId: ThemeId;
  layoutMode: LayoutMode;
  sceneId?: "none" | "maple" | "sky" | "winter" | "onyx" | "fog" | "cloud" | "night" | "roses";
  cardOpacity: number;
  cardBlur: number;
  borderRadius: number;
  fontFamily: FontFamilyId;
  usernameEffect: UsernameEffectId;
  bgEffect: BgEffectId;
  cursorEffect: CursorEffectId;
  overlayEffect?: OverlayEffectId;
  tiltEnabled?: boolean;
  animatedTitle?: boolean;
  enterScreenEnabled: boolean;
  enterScreenText: string;
  audioEnabled: boolean;
  audioTrackId: string;
  audioTitle: string;
  audioArtist: string;
  audioUrl: string;
  badges: string[];
  skills: string[];
  links: ProfileLink[];
  linkClicks?: Record<string, number>;
  pinnedRepos: PinnedRepo[];
  discordPresence: DiscordPresence;
  contributionSeed: number;
  customCss: string;
  views: number;
  kudos: number;
  totalClicks: number;
  createdAt: string | unknown;
  updatedAt: string | unknown;
}

export type BorderRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface AvatarBorder {
  id: string;
  name: string;
  nameMs: string;
  description: string;
  descriptionMs: string;
  rarity: BorderRarity;
  priceCoins: number;
  priceMyr: number;
  includedInPlans: string[];
  accentHex: string;
  sortOrder: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameMs: string;
  badgeLabel: string;
  badgeLabelEn: string;
  description: string;
  descriptionMs: string;
  priceMonthlyMyr: number;
  priceYearlyMyr: number;
  isLifetime: boolean;
  borderDiscountPct: number;
  bonusCoins: number;
  maxLinks: number;
  maxPinnedRepos: number;
  customCssAllowed: boolean;
  unlocksAllBorders: boolean;
  includedBorders: string[];
  includedBadges: string[];
  featuresMs: string[];
  featuresEn: string[];
  sortOrder: number;
}

export interface UserEntitlement {
  trialUntil?:number;
  ownerId: string;
  coins: number;
  planId: string;
  billingCycle: 'monthly' | 'yearly' | 'lifetime';
  ownedBorderIds: string[];
  unlockedBadges: string[];
  redeemedPromos: string[];
  updatedAt: string;
}

export interface OrderRecord {
  id: string;
  ownerId: string;
  kind: string;
  itemId: string;
  itemName: string;
  coinsDelta: number;
  amountMyr: number;
  status: string;
  createdAt: string;
}

export interface GuestbookEntry {
  id: string;
  handle: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  message: string;
  createdAt: string;
}
