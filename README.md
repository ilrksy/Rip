# Rip — `rip.ilrksy.com`

Customizable nocturnal `.rip` × GitHub-style biolink & identity platform built for **`rip.ilrksy.com`**.

**Live Demo:** https://rip-ilrksy.cloud.run  
**Showcase Profile:** https://rip-ilrksy.cloud.run/rez

## Features

- **Fullscreen `.rip` Profiles (`/:handle`)** — Distraction-free atmospheric profile pages with Click-to-Enter veil, floating corner HUD pills, 3D perspective card tilt with mouse-tracking specular spotlight, glowing icon badge capsule, cycling typewriter bio, Discord live activity card, and social orb dock.
- **4 Layout Engines** — *Centered Glass* (`.rip` monolith), *GitHub Bento* (2-column developer profile), *Terminal CLI*, and *Editorial Split*.
- **8 Switchable Themes** — *Obsidian Noir*, *GitHub Dark*, *GitHub Light*, *Terminal Emerald*, *Nord Frost*, *Amber Forge*, *Alabaster Paper*, and *Sakura Mist*, plus a **BM / EN** language toggle.
- **Full VFX Suite** — 8 interactive background canvas effects (*Stars*, *Constellation*, *Matrix*, *Embers*, *Rain*, *Snow*, *Fireflies*, *None*), 5 cursor effects (*Falling Sparkles*, *Magnetic Halo Ring*, *Crosshair*, *Comet Trail*, *None*), 7 username effects (*Sparkle Dust*, *Shimmer*, *Glitch*, *Ice Glow*, *Rainbow*, *Typewriter*, *None*), and 4 screen overlays (*35mm Film Grain*, *CRT Scanlines*, *Vignette*, *None*).
- **16 Animated Avatar Borders** — Collectible SVG/glow avatar frames including *Radiant Halo*, *Obsidian Eclipse*, *Plasma Arc*, *Iridescent Spectrum*, *Seraph Mecha*, *Crimson Katana*, *Founder's Laurel*, and *GitHub Octo-Nova*, purchasable with RipCoins in `/shop` with live 3D profile-card try-on.
- **4 Flexible Subscription Tiers** — *Starter*, *Plus*, *Pro Creator*, and *OG Lifetime* with border discounts, bonus RipCoins, exclusive badges, and Custom CSS unlocks.
- **Live Profile Studio (`/studio`)** — Split-screen real-time editor with 1-click GitHub profile & repository import, 52-week contribution heatmap, built-in procedural Web Audio synth tracks, visitor guestbook, link click analytics, and JSON export/import.

## Local Development

```bash
bun install
bun run build
npm start
```

Server listens on `PORT` (defaults to `8080`).

## Security Rules

Firestore security rules live in `firestore.rules` (aligned with `firebase-blueprint.json`) and can be linted with:

```bash
npm run lint:rules
```