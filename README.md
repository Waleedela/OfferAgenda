# OfferAgenda

![OfferAgenda](brand/wordmark.svg)

**A private, multilingual opportunity tracker for jobs and freelance projects.**

OfferAgenda helps job seekers and freelancers organize their next steps in a single,
calm dashboard. It is built with plain JavaScript, semantic HTML, and CSS, with
no account, database, third-party analytics, or paid service.

## Features

- Add, edit, and delete opportunities; track five pipeline stages.
- See active applications, accepted opportunities, and overdue follow-ups.
- Search and filter by keyword, type, stage, or due status.
- English, French and Arabic interface, including right-to-left layout.
- Local browser storage; CSV backup and merge-on-ID import.
- Responsive dashboard, touch-friendly bottom navigation and stacked mobile opportunity cards; offline use after the first successful load.
- Start with an empty workspace, or explicitly load fictional sample opportunities.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open http://localhost:4173. No npm install is required for running the app.
Alternatively, host these static files over HTTPS (for example, GitHub Pages).
Serving the app from a web server, rather than opening index.html directly,
enables JavaScript modules and the service worker.

## Tests

```sh
npm test
```

Unit tests cover validation, status counts, sorting and searching, Arabic CSV
round-tripping, formula escaping, merge and browser storage semantics. The
optional browser smoke test uses Playwright and Chromium:

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:e2e
```

Set CHROMIUM_PATH to a compatible installed Chromium executable if desired.
The browser test checks data editing, persistence, import/export, language
switching, mobile layout, and offline reload, and produces the screenshots.

## Data and privacy

Data is stored in localStorage for the current browser and origin. It does not
sync across devices; clearing browser data removes your records. Export a CSV
regularly; CSV files contain the notes you entered, so keep them private.
CSV imports use the exact exported schema. Matching IDs update existing records;
others are added. Formula-like text is escaped for spreadsheet compatibility.
Do not store sensitive credentials in the notes field.

## Architecture

- `index.html` and `styles.css`: accessible, responsive dashboard.
- `src/model.js`: data normalization, query, persistence and CSV handling.
- `src/i18n.js`: isolated translation dictionary.
- `src/app.js`: event handling and DOM rendering.
- `sw.js`: versioned static cache for offline use.
- `server.mjs`: lightweight local static development server.

The small, dependency-free runtime is intended to make the project easy to
inspect, modify and deploy.

## Brand assets

The SVG and PNG assets are included in `brand/`. They are ready to use;
regeneration is optional and requires Python with fontTools, Inkscape, and an
OFL-licensed Poppins Bold font supplied through the environment variable
`OFFERAGENDA_FONT`. See `brand/FONT-LICENSE.txt`.

## License

MIT. Sample data is fictional.
