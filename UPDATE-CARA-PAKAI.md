# UPDATE-CARA-PAKAI.md — Update AkunHub automatically, like the Play Store

Starting with v1.1.13, AkunHub has a **Cek Pembaruan** button in the dashboard toolbar (near the zoom − 100% + control). When a new version is available, just click **Update** in the app, then **Restart & Install**. No more downloading a zip, extracting it, and doing manual PowerShell — **for later updates**.

But that button **cannot work until steps 1–4 below are done**. Honestly: right now there is no GitHub repo, no published release, and v1.1.13 is not installed on your PC yet.

---

## 1. Create a new GitHub repo

1. Open https://github.com/new (log in with your GitHub account).
2. **Repository name:** `AkunHub`.
3. Choose **Public** (recommended — see the note below).
4. Don't check "Add a README file" (the code already has a README).
5. Click **Create repository**.

**Honest note about Public vs Private:**

- **Public (recommended):** auto-update works without any extra token. But anyone can see AkunHub's source code.
- **Private:** nobody can see the code, but auto-update needs an extra GitHub token on each PC and is more complicated — not recommended for this stage.

## 2. Replace the owner/repo placeholder

In this project folder, open **`package.json`**, find `"build"` → `"publish"`:

```json
"publish": { "provider": "github", "owner": "369isme", "repo": "AkunHub" }
```

Already changed in v1.1.15: `owner` is now **`369isme`**, repo **`AkunHub`** (https://github.com/369isme/AkunHub). This account used to be named `369isme-create` — the user renamed their GitHub account on 2026-12-10, so the old repo `369isme-create/AkunHub` no longer exists. No need to change it again.

## 3. Push the code + tag, wait for Actions to finish

In PowerShell, from the project folder:

```
git init
git add .
git commit -m "AkunHub v1.1.17"
git branch -M main
git remote add origin https://github.com/369isme/AkunHub.git
git push -u origin main
git tag v1.1.17
git push origin v1.1.17
```

(Repo: https://github.com/369isme/AkunHub — public.)

Then open the **Actions** tab in your GitHub repo and wait for the **"Build & Release Windows"** workflow to finish (green ✓). After that, open the **Releases** tab — there must be a **v1.1.17** release with the file `AkunHub-Setup-1.1.17.exe`.

If Actions is red ✗, click the workflow and read the log of the failed step.

## 4. Install v1.1.17 MANUALLY one last time

The AkunHub version currently on your PC (v1.1.13) **already has the auto-updater, but still contains the wrong placeholder repo**, and the v1.1.14 already pushed to GitHub contains the old owner `369isme-create` (that account has been renamed to `369isme`), and v1.1.15 FAILED in Actions because `scripts/verify.js` in the repo was still the old version (it wasn't uploaded during the push), so this update to v1.1.17 still has to be manual one last time — download the zip, extract it, `npm install`, `npm run build`, install.

The commands (download the v1.1.17 zip first and wait until it finishes):

```
Stop-Process -Name "AkunHub" -Force -ErrorAction SilentlyContinue
Expand-Archive -Path "$env:USERPROFILE\Downloads\akunhub-windows-v1.1.17.zip" -DestinationPath "$env:USERPROFILE\Downloads\akunhub-v1.1.17" -Force
cd "$env:USERPROFILE\Downloads\akunhub-v1.1.17\istana-virtual-windows"
npm install
npm run build
start dist\AkunHub-Setup-1.1.17.exe
```

Your accounts and login sessions are safe: the data stays in `%APPDATA%\AkunHub` and is not deleted during install/update.


## Which files are included in the push (git-ready)

This project folder is already git-ready. What gets pushed to the repo:

- `main.js`, `preload.js`, `renderer/` (all UI files + logos)
- `package.json`, `package-lock.json`
- `scripts/verify.js`, `README.md`, `UPDATE_REPO.md`, `UPDATE-CARA-PAKAI.md`
- `build/icon.png`, `build/icon.ico`
- `.github/workflows/build-release.yml` (Actions workflow)
- `.gitignore`

What is **NOT** included in the push (already excluded by `.gitignore`):

- `node_modules/` — reinstalled with `npm install` on each machine
- `dist/` — the installer build output, rebuilt with `npm run build`
- `*.log`

So just run `git add .` from the project folder — the files that must not be included are automatically skipped.


## IMPORTANT: Don't create a manual release on the GitHub website yet

**Don't** create release vX.Y.Z manually using the "Create a new release" button on the GitHub website before the workflow runs. If a release has already been created as a *published release*, electron-builder, which wants to publish as a *draft*, will skip the upload — the installer gets built but is not uploaded, and the Actions run still stays green (this is what happened in v1.1.14: run #1 succeeded in 1m 12s but the release only contained 2 source code archives, with no exe and no latest.yml).

To prevent that, `package.json` → `build.publish` has been set to `"releaseType": "release"` since v1.1.15, so electron-builder publishes to the release that already exists (published) instead of expecting a draft. So:

- The correct way: just push the tag (`git tag v1.1.17` → `git push origin v1.1.17`), and let the workflow create and fill the release.
- If a release has already been created manually, make sure `"releaseType": "release"` is already in `package.json` before pushing the tag — otherwise the installer will be built but not uploaded.


## IMPORTANT: Push ALL changed files (lesson from the v1.1.15 failure)

v1.1.15 **FAILED** in GitHub Actions because during the push only 5 files were uploaded (package.json, main.js, README, UPDATE_REPO, UPDATE-CARA-PAKAI) — **`scripts/verify.js` was NOT uploaded**, so verify.js in the repo was still the old version that checked for owner `369isme-create` and version 1.1.14, and the "Verifikasi kode" step failed (3 checks FAILED), so the installer was not built.

So when pushing a new version, **upload ALL changed files**, not just a few. The safest way: from the project folder run `git add .` then `git status` and make sure `scripts/verify.js` (and every other changed file) is in the list — don't upload files one by one through the GitHub website.

## 5. How to release the next version (v1.1.17 onward)

1. Bump the version in `package.json` (and `APP_VERSION` in `main.js`).
2. Commit + push to the repo.
3. Create a new tag: `git tag v1.1.17` then `git push origin v1.1.17`.
4. Wait for Actions to finish — the installer appears in Releases.
5. In AkunHub, click **Cek Pembaruan** → if there is an update, click **Update** (wait for the download to reach 100%) → click **Restart & Install**. Done, the app restarts with the new version.

## How to use the Update button (after steps 1–4 are done)

| Display | Meaning |
|---|---|
| `AkunHub sudah versi terbaru (v1.1.17).` | No update. |
| `Update tersedia v1.1.14` + **Update** button | There is a new version — click **Update** to download it. |
| `Mengunduh update… 45%` | Downloading, wait until it reaches 100%. |
| `Update v1.1.14 sudah diunduh` + **Restart & Install** button | Click it — the app restarts and the update is installed. |
| `Belum bisa cek update — repo GitHub belum disiapkan` | The repo/release doesn't exist on GitHub yet, or the repo configuration in `package.json` is empty. |
| `Gagal cek update: ...` | No internet, or the release hasn't been published yet. |

The app also checks for updates itself silently every time it opens — only telling you when there is an update.
