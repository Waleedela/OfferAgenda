# Release validation

Version 1.3.3: seven automated tests pass (six model tests and one HTTP asset test). The SVG logo was reviewed in light and dark contexts, and the app icon was inspected at 16, 32, 48 and 96 pixels.

The server serves every resource required by the offline service worker, including both PNG icons.

GitHub Actions completed both the Node and Playwright/Chromium browser suites successfully on December 31, 2026. The browser checks covered adding, editing and deleting opportunities, persistence, CSV import/export, demo data, Arabic RTL, French, mobile layout and offline reload.

- [Successful test run](https://github.com/Waleedela/OfferAgenda/actions/runs/53040279853)
