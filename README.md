# Gole Web UI — Visual Regression & Accessibility Testing

Visual regression and WCAG 2.1 AA accessibility test suite for a React 19 storefront rendering prices, order IDs, dates, times, and live numeric input using the official **Gole Number System** packages.

> **Attribution:** `Gole Number System™ by eSetu Solutions Pvt. Ltd. – https://esetu.in`

## What Was Built
- **Demo React + Vite Storefront (`src/`):** Uses `<GoleProvider>`, `<Gole>`, `<GoleCurrency>`, `<GoleText>`, `<GoleDate>`, `<GoleTime>`, `<GoleInput>`, `<GolePairs>`, `useGole()`, and `useGoleFontReady()` with a query switcher (`?build=ligature` vs `?build=pua`) so only **one** font build stylesheet loads per page load.
- **Automated Test Suite (`tests/run_visual_a11y.mjs`):** Uses `playwright-core` + `@axe-core/playwright` across **Google Chrome** and **Microsoft Edge** covering:
  - Font readiness (`GoleStandard` loaded via `document.fonts`)
  - Visual baseline screenshots (`tests/baselines/*.png`)
  - WCAG 2.0 / 2.1 A & AA `axe-core` scans
  - Screen-reader semantics (`role="img"`, `aria-label`) & copy/paste DOM text (`Ligature` vs `PUA`)
  - Zoom levels (`100%`, `125%`, `150%`, `200%`) & mobile viewport (`375x812`)
  - Keyboard interaction & live preview updates on `<GoleInput>`
- **Analysis Report (`docs/`):**
  - `docs/Gole_Web_UI_Visual_Accessibility_Report.pdf` (Visual Regression Plan, Accessibility Checklist, Measured Results, Sample Bug Report, Sources & Assumptions)
  - `docs/measured_results.json` (raw measured test output)

## Official Packages & Versions Used
| Package | Version | Licence |
| --- | --- | --- |
| `@gole-number-system/react-gole` | `1.0.0` | MIT (code only) |
| `@gole-number-system/gole-core` | `1.0.0` | MIT (code only) |
| `@esetu-solutions/gole-number-system-fonts` | `1.0.2` (bundled via `gole-core`) | Gole Number System Community Licence v1.0 |
| `react` / `react-dom` | `^19.0.0` | MIT |
| `playwright-core` | `^1.50.0` | Apache-2.0 |
| `@axe-core/playwright` | `^4.10.0` | MPL-2.0 |

Font files remain unmodified inside `node_modules/@esetu-solutions/gole-number-system-fonts`.

## Setup & Run Steps
```bash
npm install
npm run build
npm test
```
Optional environment variables are listed in `.env.example` (`BASE_URL`, `BROWSER_CHANNEL`).

## Measured Results (`docs/measured_results.json`, Executed Dec 18, 2026)
- **Browsers Tested:** Google Chrome (`chrome`) and Microsoft Edge (`msedge`), headless Windows 11.
- **Total Checks:** **26 passed, 2 failed** (28 total).
- **Axe-core WCAG 2.1 AA:** **0 violations** across Chrome & Edge on both `ligature` and `pua` builds.
- **Zoom Checks (`100%`–`200%` at `1280x800`):** Passed (`scrollWidth: 1280 <= innerWidth: 1280`).
- **Keyboard & `<GoleInput>`:** Typing `"987.5"` updated live decimal readout to `"987.5"` in both browsers.
- **Copy/Paste Findings (Measured):**
  - `ligature` build: `₹12,747.20` exposes `aria-label="₹12,747.20"` and DOM text `₹012747.20` (includes left-padding `0`); qty `3` has text `0003`.
  - `pua` build: `aria-label` stays clean (`"₹12,747.20"`, `"3"`), while DOM text contains PUA characters (`\uE441`–`\uE4A4`), which paste as unreadable characters outside the `GoleStandard` font.
- **Visual Baseline Parity:** Identical PNG byte sizes across Chrome and Edge (`63,211` B Ligature desktop, `62,910` B PUA desktop, `62,002` B mobile).
- **Real Defect Caught (2 failures):** `mobile 375x812 layout & baseline` failed in both Chrome and Edge with **`scrollWidth=507 > innerWidth=375`** (CSS Grid track missing `min-width: 0` on `.card`, causing the orders table card to overflow past the viewport).

## Known Limits & Assumptions
- Firefox and Safari/WebKit were not executed locally in this Windows environment (documented in the Visual Regression Test Plan as CI targets).
- Automated `axe-core` cannot replace manual testing with NVDA, VoiceOver, or JAWS; screen-reader announcements in the checklist rely on verified DOM ARIA attributes plus planned manual verification steps.
- `GoleNumber` ligature copy/paste preserves padded digits (`0123`, `0003`), which is expected per the `gole-core` documentation (`padInteger` / `minPairs`).
- AI assistance was used to scaffold test scripts and structure documentation; all package versions, outputs, screenshots, and pass/fail counts were directly measured via Node, Vite, Playwright, and `axe-core`.

## Sources
- eSetu Gole Demos: https://www.esetu.in/experience-in-gole
- Official Packages & Integration: https://www.esetu.in/gole-number-system/technology-integration
- Gole Fonts Repository: https://github.com/esetu-solutions/gole-number-system-fonts
- Gole Community Licence v1.0: https://www.esetu.in/gole-number-system/licence
- Installed package READMEs & TypeScript definitions (`@gole-number-system/gole-core@1.0.0`, `@gole-number-system/react-gole@1.0.0`)

## Licence
Code in this repository is under the **MIT License** (see `LICENSE`). The `GoleStandard` font and Gole Number System are licensed under the **Gole Number System Community Licence v1.0** (`https://www.esetu.in/gole-number-system/licence`).
