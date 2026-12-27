# Voltinha Brasil — Project Brief & Launch Plan

We are building **Voltinha Brasil**, a hyper-local Brazilian edition of **Voltinha** (`voltinha.pt`), forked directly from the production codebase in this repo (`nunoserrapedro/voltinha-br`).

## 1. What Is Already Built & Must Be Preserved
Do NOT rewrite the core engine — leverage 100% of what's already working:
- **Daily 7-question trivia game** (`PlayView.jsx`, `server.js`, `src/engine/matcher.js`): 30s per question (45s Jovem/Sub-15), 6 rarity tiers (`10 / 25 / 40 / 55 / 75 / 100 km`), dynamic km scoring, server-verified `kmSeal`, idempotent `questionIndex` upsert, streaks + banked rest days.
- **Live Vertex AI Judge** (`src/engine/aiJudge.js`): uses `gemini-3-flash-preview` on `locations/global` (`thinkingConfig: { thinkingBudget: 0 }`) for automatic live fallback on `no_match` in Daily `/check`, `"Isso devia contar"` appeals (with Wikipedia grounding), and Bomba live turns. Auto-learns valid answers into Firestore.
- **100 km Collector Card + AI Cartoon Selfie** (`src/engine/aiAvatar.js`, `LynxCelebrationModal.jsx`, `src/utils/shareCard.js`): uses Vertex AI `gemini-2.5-flash-image` (`global`) to turn a player's selfie into a 16-bit pixel-art cartoon character inside the golden circular medallion (strictly 1/player/day on first 100 km hit, spoiler-free WhatsApp share, photo processed in memory only).
- **Alternating 24h Cinema Share Postcards** (`src/utils/shareCard.js`): odd days = animated GIF Road Movie (`gifenc`, 22 frames @ 160ms), even days = static 1080×1350 Vintage 60s poster.
- **Bomba Voltinha** (`BombPartyView.jsx`): real-time SSE multiplayer party mode with 10 vehicle avatars (5×2 grid).
- **Garage & Trophies** (`src/data/garage.js`, `GarageModal.jsx`, `LeaguesView.jsx`): 10 unlockable vehicles + 8 collectible trophies; tapping the vehicle on the "Hoje" coastal road opens the Garage modal directly.
- **Retention & Security**:
  - Cloud Scheduler + FCM Web Push (`POST /api/cron/reminders?type=morning|streak_rescue`, `public/firebase-messaging-sw.js`, 1-tap opt-in bar in `DailyReminderCard.jsx`).
  - Firebase App Check (reCAPTCHA Enterprise) guarding `/api/lynx-avatar` and live AI Judge.
  - Curator Dashboard (`TrafficDashboard.jsx`) with 48h 3-hour traffic chart, owner telemetry exclusion, and appeal review.

## 2. Design & Art Rules (Keep 100% Consistent)
- **Mobile-first (`360px`)**, Light + Dusk Dark Mode, WCAG AA contrast, zero horizontal overflow, safe areas respected.
- **Pixel art**: chunky 16-bit style, 1px dark `#16161D` outlines, vibrant flat colors, transparent PNGs with zero dark-mode halos (`128×128` for vehicles, `64×64` for fauna/trophies/icons, `image-rendering: pixelated`). No OS emojis in UI (emojis OK in WhatsApp share text).
- **UI hierarchy**: flat sections (no cards inside cards), edge-to-edge hero banners (`184px` Home, `164px` Results/Ranking/Archive, `144px` Bomba), 5 tabs on both mobile & desktop (`Hoje`, `Bomba`, `Ranking`, `Arquivo`, `Menu`).
- **Never deploy without my approval.** Show previews of new pixel art / screens before publishing.

## 3. Brazil Project Details
- **Brand name & domain:** Working title `Voltinha Brasil` / temporary internal domain `partiu-br.cloud.run` (centralized in `src/config/brand.js` + `PUBLIC_SITE_URL` env override until the final Brazilian brand/domain — e.g. `Partiu` / `partiuquiz.com.br` — is finalized)
- **Firebase / GCP Project ID:** `voltinha-br-game`
- **GCP Region / Firestore Location:** `southamerica-east1` (São Paulo)
- **Timezone:** `America/Sao_Paulo`
- **Locale:** `pt-BR`
- **Firebase Web App Config:** Stored in `firebase-applet-config.json` (and mirrored in `public/firebase-messaging-sw.js`) once the Web App & Firestore Enterprise DB are provisioned in `voltinha-br-game`.
- **Admin emails:** `nunoserrapedro@gmail.com`, `pedropalmafelix@gmail.com`

## 4. Ordered Implementation Steps
Execute these phases in order, checking in at key design/content milestones:

### Phase 1 — Infrastructure & Locale Re-pointing
1. Update `firebase-applet-config.json` and `public/firebase-messaging-sw.js` with the new Brazil Firebase config.
2. Point `GCP_PROJECT` in `server.js`, `src/engine/aiJudge.js`, and `src/engine/aiAvatar.js` to `voltinha-br-game`; update domain references (`voltinha.pt` → `voltinha.com.br`) in `index.html`, `public/manifest.webmanifest`, `server.js`, and share cards.
3. Switch all timezone logic from `Europe/Lisbon` → `America/Sao_Paulo` (`server.js`, `PlayView.jsx`, `LynxCelebrationModal.jsx`, `reminders.js`, etc.).
4. Adapt all UI copy from `pt-PT` → natural `pt-BR` (*celular*, *tela*, *ônibus*, *sequência*, etc.).

### Phase 2 — Brazil Data & Hyper-Local Questions (`src/data/`)
5. **`districts.js`**: replace 18 Portuguese districts with the **27 Brazilian states (UFs)** and 5 regions (Norte, Nordeste, Centro-Oeste, Sudeste, Sul).
6. **`animals.js`**: replace with 6 Brazilian fauna rarity tiers (keep exact km: `10 / 25 / 40 / 55 / 75 / 100`), e.g. *Bem-te-vi (10)*, *Capivara (25)*, *Tucano (40)*, *Tamanduá-bandeira (55)*, *Arara-azul (75)*, ***Onça-pintada (100)***.
7. **`garage.js`**: replace with 10 iconic Brazilian vehicles (e.g. *Fusca*, *Kombi*, *Bonde de Santa Teresa*, *Brasília*, *Opala*, *Buggy das Dunas*, *Jangada*, *Moto CG*, *Trio Elétrico*, *14-Bis*) and Brazilian trophy names.
8. **`routes.js`**: create 700 km weekly Brazilian road trips (*Estrada Real*, *Rio–Santos*, *Litoral Nordestino*, *Serra Gaúcha*, *Pantanal*, *Amazônia*).
9. **`journeys.js` / `launchWeekJourneys.js` / `bombTeenDeck.js`**: author 14+ hyper-local Brazilian daily journeys + Brazilian Bomba deck (*Novelas*, *MPB/Sertanejo/Pagode*, *Culinária Regional*, *Futebol Brasileiro*, *Cidades & Praias*, *Gírias do Brasil*, *História & TV*).
10. **`src/engine/aiJudge.js`**: adapt system prompts & examples to `pt-BR` / Brazilian culture + Wikipedia `pt` grounding.

### Phase 3 — Brazilian 16-bit Pixel-Art Asset Pack (`public/images/`)
11. Design and show previews before applying:
    - App icon (512px) + 32px favicon.
    - Full-bleed hero road scene (`hoje-road-clean.jpg` — Brazilian coast/serra), Ranking, Bomba, Archive, and Vintage postcard backgrounds.
    - **Onça-pintada 100 km** Collector Card backdrop (`lince-100km-bg.jpg`).
    - 6 Brazilian fauna sprites (`64×64`) + 10 Brazilian vehicle sprites (`128×128`, verified spotless on Light & Dark mode).

### Phase 4 — Deploy, Security & Automation (`southamerica-east1` São Paulo)
12. Enable GCP APIs: `run`, `firestore`, `aiplatform`, `fcm`, `cloudscheduler`, `monitoring`, `firebaseappcheck`, `recaptchaenterprise`.
13. Deploy Cloud Run service in `southamerica-east1` with `CRON_SECRET` env var (or Secret Manager per GCP policy).
14. Create & register Firebase App Check (reCAPTCHA Enterprise) key for `voltinha.com.br` and update `APP_CHECK_SITE_KEY` in `src/firebase.js`.
15. Create two Cloud Scheduler jobs in `southamerica-east1` (`America/Sao_Paulo`): `09:00` morning route push and `21:00` streak-rescue push.
16. Set up Cloud Monitoring HTTPS Uptime Check + Down/5xx email alerts (`nunoserrapedro@gmail.com`).
