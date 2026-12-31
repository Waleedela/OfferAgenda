# Release candidate validation

Version 1.3.3: seven automated tests pass (six model tests and one HTTP asset test). The SVG logo was reviewed in light and dark contexts, and app icon rasterizations were inspected at 16, 32, 48 and 96 pixels.
The server now serves every file required by the service worker, including both PNG icons.
The full Chromium integration suite is provided and is configured in GitHub Actions. It has not yet been run successfully in the build environment because Chromium is unavailable. Desktop/mobile integration and offline reload should be verified before promoting the release candidate as stable.
