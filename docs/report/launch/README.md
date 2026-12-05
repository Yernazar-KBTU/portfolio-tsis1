# T8 - Deployment and launch evidence

| Item | Value |
|---|---|
| Public URL | https://yernazar.freedev.app (redirects to `/en/`; `/ru/`, `/kk/`) |
| Hosting | InfinityFree free plan, free subdomain `freedev.app`, files in `htdocs/` |
| First launch | 2026-12-05 00:47 (Almaty), build of commit `b788073`, uploaded as a ZIP through the File Manager by the ChatGPT planner session with the student logged in (evidence 20) |
| Checks of the first launch | 2026-12-05 01:20 by Claude Code: `/` → `/en/`, `/ru/`, `/kk/` answer 200 with the right `lang`, `.htaccess` security headers present, favicon is the repository one (evidence 22) |
| Release | tag `v1.0-submission`; archive `release/portfolio-tsis1-v1.0.zip` (75 files incl. `.htaccess`, 1,366,545 bytes, SHA-256 `117ed0ae…f979e82f`) |
| Release upload | **pending** - no FTP settings were available to the unattended run of 2026-12-05; the student uploads the ZIP (File Manager → Upload → Extract into `htdocs`) or runs `bash scripts/deploy-ftp.sh` |
| Live test of the release | **pending** - after the upload: `BASE_URL=https://yernazar.freedev.app npm run test:live` (or `bash run-final.sh --live`), then screenshots in this folder |

## Screenshots of the live site

To be added after the upload (desktop 1440 and phone 390 in EN, RU and KZ, browser frame with the HTTPS padlock).
Until then the report shows screenshots of the same build served locally (`../../readme/`), labelled as local.

## Hosting limitations (InfinityFree free plan)

- No SSH, no Node.js or build on the server: only static files + PHP; every update is a manual upload of `dist/`.
- Daily limits on hits and CPU, a limit on the number of files (inodes), files above a few MB are not allowed;
  the site is small (1.8 MB, 75 files), so it is far below them.
- Free subdomains may show an InfinityFree interstitial or "suspended" page if limits are exceeded; the provider
  may also block automated clients (security check), which can make `test:live` fail even when the site works.
- The free SSL certificate must be installed before `.htaccess` forces HTTPS + HSTS; issuing it can take time.
- No server-side mail (`mail()` blocked), hence the optional Web3Forms form (D13).
- The live site can lag behind `main` because deployment is manual.
