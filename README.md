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
npm ci
npm run build
FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 PORT=8091 RIP_ORIGIN=http://127.0.0.1:8091 npm start
```

Use Node 22 or newer. Start a Firestore emulator on localhost port 8787 first. Bootstrap writes seed records to the selected database. The server listens on PORT and defaults to 8080. See [Panduan Studio dan API](PANDUAN.md) before enabling external accounts.

## Security Rules

Firestore security rules live in `firestore.rules` (aligned with `firebase-blueprint.json`) and can be linted with:

```bash
npm run lint:rules
```
## Profile templates

Open `/dashboard/templates` or choose **Templates** from the main navigation. The catalogue contains 51 bundled looks. Fourteen names and their initial counts follow the supplied screenshot and guide. The remaining looks consist of four profile presets and 33 original variations. The artwork is illustrative, including interpretations of toji and cutest for which the guide reported a failed preview. Counts are examples, not live community totals. Free and Premium are catalogue filters. Applying a look edits the Studio draft without publishing it. The existing Studio save flow needs Firebase sign-in and Firestore rules that allow the optional `sceneId` and new filters.

Favorites, likes, usage history and owned templates are stored per browser and account. Use **More → Share link** to share a preset or a visual-only remix. Studio JSON export also includes visual settings only. It excludes linked accounts, credentials, private configuration and media URLs. A custom link contains the template name and allowed visual properties in its URL fragment. Anyone with the link can read those settings. A recipient can apply the look to their own draft.

Studio detects supported HTTPS social links. A public numeric Discord ID registered with Lanyard enables the presence socket. The client attempts an HTTP fallback and reconnects when the tab becomes visible. Clear the numeric ID for manual mode.

For local testing, point the server at a Firestore emulator before opening the app. Bootstrap requests seed the configured database. The browser Firebase SDK still uses its configured project. The optional gallery test blocks browser requests outside the local origin. With Python Playwright and Chromium installed, run:

```sh
npm run build
FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 PORT=8091 npm start
# In a second terminal
export RIP_ORIGIN=http://127.0.0.1:8091
python tests/gallery_smoke.py
python tests/story_smoke.py
python tests/story_media.py
```

### Profile decorations

The profile builder supports separate avatar and Discord widget decorations, illustrated frame layers, profile effects and nameplates. Demo routes are `/rez` and `/fe4r`. Try **Studio → Assets → Discord Decorations**, then **Fullscreen**. The **Events** filter groups seasonal collections by name. The existing 640 procedural Rip variants remain separate from these assets.

The source tree contains WebP stills and ten APNG samples. For a self-contained deployment, run `npm run decorations` before starting Vite or building. This fetches approximately 1 GB of PNGs and verifies their Git object IDs against the pinned manifest. Use `npm run decorations -- --check` to verify the cache without downloading anything. The local cache is ignored by Git. Both the preview site and Express serve it under `/assets/decor/live/`. Vite chooses local URLs at startup if every file is present. Otherwise non-sample APNGs are loaded on demand from the pinned public archive. Each animation falls back to a local still on failure. The reduced motion setting uses stills throughout the catalog. Run `python tests/decorations.py` against the same emulator setup as the other browser tests.

Catalog data and graphics came from the [community collectibles archive](https://github.com/JulesZYTB/discord-collectibles-downloader/tree/b15649123faed1665dd5ff25fb1711d687a38c3c/discord_collectibles). The asset IDs and original paths for animated items are in `src/story/collectibles.json`. The selected set excludes game assets and licensed character collections. Most card effects use a looping layer adapted to the Rip card aspect ratio. Borders use transparent edge layers with alignment offsets. These graphics remain the property of their respective owners. The archive's software license does not establish redistribution rights for the art. Check usage rights for your intended deployment. Demo portrait stills come from the supplied screen recordings. No Discord entitlement or account setting is modified.
