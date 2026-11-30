# FFXIV Radar

**Live at [ffxivradar.space](https://ffxivradar.space/eorzeaOverview)**

A companion web app for Final Fantasy XIV players. Rare resources in the game appear for minutes at a time, on a clock and weather cycle of their own. FFXIV Radar works out what is available right now, where it is, and how long until the next one, for mining, botany, fishing and sightseeing. It also maps hunts, FATEs, aether currents and points of interest in every zone.

![Table of gathering nodes with live countdowns, filters and map coordinates](https://stjepanerdeljac.com/projects/ffxivradar-timers.jpg)

![Interactive zone map with marker layers for gathering, fishing and hunts](https://stjepanerdeljac.com/projects/ffxivradar-map.jpg)

| | |
|---|---|
| **6,977** | game records, searchable and filterable |
| **135** | live timers on the in-game clock |
| **12** | routes, from phone to desktop |
| **72** | automated tests |

## Stack

- **Front end:** Vue 3, TypeScript, Vue Router, Leaflet, Sass, Vite
- **Back end:** a Node.js serverless function on Vercel, with Cheerio
- **Tests:** Vitest with jsdom
- **Hosting:** Vercel, on a custom domain, with a build on every push

## Technical decisions

1. **Countdowns come from a model of the game's clock.** A day in the game lasts 70 real minutes, and the weather changes three times in it. Both run from the Unix epoch, so any moment maps straight to a weather window. [src/hooks/hooks.ts](src/hooks/hooks.ts) walks those windows to find when a spawn ends and when the next begins, up to 500 windows (about eight days) ahead. It handles the 29 timers that cross midnight and the fish that need one weather to follow another, and it caches each answer until it expires.
2. **One clock for every countdown.** When each component ran its own interval, the same node could read `43m 4s` on one part of the page and `43m 5s` on another. `useNow()` in the same file gives the countdowns one shared timestamp, and its interval runs only while something is listening.
3. **Weather for zones the library does not know.** The `eorzea-weather` package covers the game up to Shadowbringers and throws for the zones after it. [src/modules/weatherRates.ts](src/modules/weatherRates.ts) adds the 16 Endwalker and Dawntrail zones from the game's own rate tables, and [its tests](src/modules/weatherRates.test.ts) check the result.
4. **Prediction is tested on the production data.** [src/hooks/fishWindows.test.ts](src/hooks/fishWindows.test.ts) loads the same JSON the app ships, so a bad row in the data fails a test as a bug in the code would. It pins the fix for fishing holes whose zones carry no weather code.
5. **An outage upstream does not have to take the page down.** [api/_lodestone.ts](api/_lodestone.ts) reads a character profile from the Lodestone, keeps it for 30 minutes, and serves the old copy if the next read fails. Vercel's edge cache sits in front of it. Vite serves the same file in development, so there is one implementation.

## Accessibility

A UI and accessibility audit in July 2026, in [UI-UX-AUDIT.md](UI-UX-AUDIT.md), closed 33 of 36 findings. On the main table page it measured 212 controls that were not native buttons, out of a keyboard's reach, and none after the fixes.

## Run it

You need Node 24.15 or newer.

```sh
npm ci
npm run dev
```

The dev server runs on http://localhost:6020, or the next free port, and answers `/api/character` too. No configuration is needed. `LODESTONE_CHARACTER_ID` and `LODESTONE_REGION` choose a different character.

## Test it

```sh
npm test
npm run build
```

`npm test` runs the 72 tests. `npm run build` type-checks first and fails on any type error.

## How AI was used

I wrote the core app between March and June 2026, in 130 commits: the data, the in-game clock and timers, the Leaflet map, the tables and the deployment. During that time I used Claude for code clean-up in three commits, and their messages say so (28 May and 22 June).

From July I used Claude Code for:

- **Features:** it co-authored 34 commits on 18 July, mostly the FATE and hunt tables on the map page and the Weather Patterns page. Each carries a `Co-Authored-By` line. Later ones do not ("claude ui/ux fixes" on 26 July, for example), so the line undercounts its share.
- **Timing fixes:** the window prediction in decision 1 replaced my first countdown, which rounded game minutes to three real seconds and could not handle windows that cross midnight.
- **Tests, and the accessibility and UI audit.**

[CLAUDE.md](CLAUDE.md) holds the instructions it works from, including the bugs and data gaps I know about.

---

Code is under the [MIT License](LICENSE). FINAL FANTASY XIV is a registered trademark of Square Enix Holdings Co., Ltd. This is an unofficial fan project, not affiliated with or endorsed by Square Enix.
