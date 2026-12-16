# Pokémon: Living Adventure

A local, single-player, AI-assisted Pokémon-style text adventure. The player describes actions in natural language; the Game Master narrates outcomes, while deterministic game systems own combat, capture, party, and save state. Significant scenes can be illustrated with an image-generation API.

> Fan-made personal project. Not affiliated with Nintendo, The Pokémon Company, or Game Freak. Pokémon names and related marks belong to their respective owners. No official artwork, music, or game assets are included.

## Requirements

- Node.js 20.19+ (Node 22 LTS recommended)
- npm
- Optional: OpenAI API key with access to a text model and image generation

## Start locally

1. Extract the project folder.
2. Open a terminal in that folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Add your API key to `.env` if you want AI narration and generated illustrations. Without a key, the game runs in local fallback mode with basic scripted narration and encounters.
6. Start:

   ```bash
   npm run dev
   ```

7. Open http://localhost:5173

## Current presentation and opening

- Pixel-art Pallet Town scene stays visible while you read and interact.
- Choose when you reach Professor Oak: **early (6:30 AM)** before Gary and Ash, **on time (8:00 AM)** during Gary's arrival window, or **late (9:30 AM)** when Ash arrives after missing the initial distribution.
- The opening is set in the original Indigo League era. Ash and Gary are story characters, not the player's required companions; the Game Master should let their lives continue independently.
- Wild encounters switch into an enhanced classic battle presentation with an entrance transition, separate trainer/Pokémon positions, HP bars, move buttons, and a return to the world after the encounter.
- Generated story illustrations are requested in original retro pixel-art style.

## Features in this prototype

- Natural-language action input
- AI Game Master using the OpenAI Responses API when configured
- Local fallback narration without an API key
- Generated image illustrations for AI-designated significant moments
- Starter selection: Eevee, Pikachu, Bulbasaur, Charmander, Squirtle
- Sample Pokémon species data
- Random encounters, turn-based moves, type effectiveness, capture attempts
- Party, inventory, basic healing, Pokédex seen/caught counters
- Local JSON save in `saves/slot1.json`

## Important limitations of this first build

This is a working foundation, not a finished commercial-quality RPG. The first build has a small sample species roster, simplified type chart and battle rules, one save slot, basic evolution data (evolution execution is not implemented yet), no official artwork, and no full canonical Pokédex. The AI narrator is deliberately not allowed to directly mutate combat or inventory values. The server currently keeps the active game in memory and writes a local save after each action.

## API and privacy

The API key is read only by the local server from `.env`, never shipped to the browser. AI story prompts include the current game state and the action entered. Image prompts are sent to the configured image provider when image generation is triggered. Do not commit `.env` or share your API key.

## Project structure

- `src/` — React interface
- `server/` — API, game state, combat, persistence, AI integrations
- `data/` — starter species data
- `saves/` — created automatically on first save

## Troubleshooting

- If port 3001 is already in use, set `PORT=3002` in `.env` and change the Vite proxy in `vite.config.ts` to `http://localhost:3002`.
- If image generation is unavailable, the story continues without an image.
- If you have no API key, local fallback mode remains playable.

## iPhone offline app build (PWA)

This revision includes an installable Progressive Web App shell and a browser-local game mode. The core adventure, battles, party, inventory, and save slot run on-device; save data is stored in this browser's local storage. No account, server, Wi-Fi, or API key is required during play after installation and the first successful load.

### Build and preview

```bash
npm install
npm run build
npm run dev
```

For iPhone installation, deploy the built `dist/` directory to an HTTPS static host. Open that HTTPS URL in Safari, let the app load once while online, then use **Share → Add to Home Screen**. Launch it from the new Home Screen icon. The service worker caches the app shell for offline launches. Do not clear Safari website data if you want to preserve the local save.

### Current offline-mode scope

The offline mode includes the opening in Pallet Town, local story responses for common actions, Route 1 travel, wild encounters, turn-based battles, catching, healing, party and inventory state, and local save/load. The AI-powered free-form Game Master and generated story illustrations from the earlier server prototype are not available offline; this build uses authored local responses instead. More locations, NPC schedules, and richer offline dialogue can be added to the local game engine in later iterations.
