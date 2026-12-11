# AkunHub — Windows

> Previously named **Istana Virtual**. The new name started in v1.1; account data and login sessions from v1.0.0 are migrated automatically (see "How to update from v1.0.0 to v1.1"). The project folder in the VM is still `istana-virtual-windows/` — only the display / product name changed.

A real Windows app (not a web prototype) for managing many AI, social media, and email accounts in one place — inspired by Istana Virtual at [istanavirtual.my.id](https://istanavirtual.my.id/).

It looks the same as the prototype: dark theme with teal accent, **AKUNHUB** header — *Semua Akun, Satu Tempat.*, lifetime license, **Cari akun...** search column, **AI / Media Sosial / Akun** tabs, account cards with a **BUKA** button, favorite star, and three-dot menu.

## Most important: logins are truly separate per account

This is what the web prototype **could not** do, and what is solved here.

Each account uses **its own Electron partition**, for example:

| Account | Partition |
|---|---|
| 1 Muse AI (email A) | `persist:muse-muse-01` |
| 2 Muse AI (email B) | `persist:muse-muse-02` |
| 1 Gmail | `persist:gmail-gmail-01` |

A partition is storage (cookies, localStorage, cache, login session) kept separate on the Windows disk, in the folder:

```
%APPDATA%\AkunHub\Partitions\persist-<layanan>-<akun>
```

As a result:

- Clicking **BUKA** on 1 Muse AI opens email A's session, and 2 Muse AI opens email B's session. The two **never mix**, because their cookies are different.
- Services open **inside the app** (a WebContentsView panel below the app's top bar), **not** thrown out to Chrome and **not** using Chrome Profiles.
- Closing and reopening the app **does not log you out** — the session stays saved in that partition until you press **Logout akun ini**.
- Logging out of one account only deletes that account's session. Other accounts are unaffected.
- Login windows (e.g. the Google popup) open in the same view, so they keep using that account's partition/session.

### About passwords and login status — read this first

- This app **never asks for, sends, or stores any password**. There is no password field anywhere.
- You log in **yourself, inside the app**, on each service's official page (muse.ai, Google, etc.).
- The only thing the app stores is account metadata in `%APPDATA%\AkunHub\accounts.json`: name, email label (just a marker text — **not** proof of login), notes, URL, favorites, and last-opened time. Before saving, any field named password/token/secret/cookie is discarded by the main process.
- Account cards **do not show a "Terhubung" status**. Whether an account is currently logged in can only be seen inside that service's own page. The email label on a card is not proof of login — don't be fooled by it.

## Services (19 services, max. 100 accounts per service)

**AI:** Flow, Suno, ElevenLabs, Claude, ChatGPT, Gemini, Dola, Muse AI, Cue by Manus.
**Media Sosial:** YouTube, Instagram, Threads, Facebook, TikTok (after Facebook).
**Akun:** Gmail, Outlook, Proton Mail, Shopee, Chrome (at the very bottom, after Shopee, standard full-colour generic Chrome logo, URL `https://www.google.com/chrome/`).

Muse AI already comes with 11 starter accounts (1–11 Muse AI), matching the screenshot. Each service's logo uses the original logo with the brand's official colours, unchanged (Muse = blue M, Chrome = standard full-colour generic logo, etc.).

## What's new in v1.1 — Chrome-like tabs

**v1.1.1 (fix):** the Edit Account modal can now scroll — its content is limited to the screen height and the **Batal / Simpan** buttons always stick to the bottom, so they are no longer cut off on small screens.

**v1.1.2 (fix):** the **← Daftar** button in the address bar was removed — it did exactly the same thing as the **+** new-tab button in the tab strip, so only **+** opens a New Tab now.

**v1.1.3 (fix):** New Tab behaves like Chrome — the **+** button no longer keeps creating new empty New Tabs when one already exists (it just activates it), and opening an account from a New Tab **replaces** that New Tab with the account tab instead of adding another tab next to it. So empty New Tabs no longer pile up.

**v1.1.4 (fix):** the **× Close tab** button in the address bar was removed — it did exactly the same thing as the × in the **— □ ×** group and the × on each tab. The address bar now only contains ← → ⟳, the URL box, — minimize tab, ⏻ logout, and ↗ open in a new tab.

**v1.1.34 (new): Top 20 AI + Top 20 AI Agent (50 presets, 17 CLI tools, 21 agent hubs) + working popups inside AkunHub + Free / Paid menus.** **Top 20 AI:** 7 new providers — Llama, Microsoft Copilot, Yi, ERNIE, Amazon Nova, AI21 Jamba, Inflection Pi — join the 13 already present (presets 40 → 50), each with its real logo and official URL. **Top 20 AI Agent:** 16 new agent hub pages — Manus AI, OpenClaw, Hermes Agent, Devin, Cursor Agent, Windsurf, Replit Agent, CrewAI, AutoGen, LangGraph, Browser Use, OpenHands, Aider, Cline, AutoGPT, Open Interpreter (hubs 5 → 21), plus 10 new CLI tools with their official install commands (CLI Tools 7 → 17). Every hub works like the existing ones: real account counts, working open/add buttons, clickable modules with honest detail views, no fake status. **Honest logo gap:** Open Interpreter genuinely has no logo anywhere (empty org avatar, no logo on its docs or README, no Commons file), so its hub uses a generic terminal line icon — not a letter tile, not a redrawn logo. Devin's logo is only available at 128px (favicon) and is used as-is. Windsurf and AutoGPT get a white disc behind their dark marks on the dark hub pages. Amazon Nova's endpoint needs AWS SigV4, not a plain API key — the Endpoint page says so. **Popups fixed:** account tabs now open real popup windows with the same account partition, so OAuth and connector flows (e.g. the GitHub Connect button in Muse) work inside AkunHub instead of failing with "Couldn't open the connection page" — window.open() returns a real window now. Still HTTPS-only, same hardening (webSecurity, contextIsolation, sandbox), and popups close with window.close() or the window button. **Free / Paid menus:** two new sidebar menus that link to each other, so you can start free and switch to paid whenever you are ready. Free collects every honest free way to use AkunHub — the 4 Free providers (iFlow AI, Qwen Code, Gemini CLI, Kiro AI), OpenRouter's free $0 models (live list on openrouter.ai/models, never hardcoded — free models still need a free OpenRouter API key, $0 usage), and OAuth/CLI tools used with your own account. Paid lists all 33 API Key providers with the existing Connect flow (API key stored encrypted, Connected status only after a real test) and an honest note that paid API use is billed per token, not a subscription quota. No fake quotas or credits anywhere. **Marketplace menu:** a new sidebar menu with all 14 big marketplaces — Shopee (already a built-in service, linked not duplicated), Tokopedia, Lazada, Bukalapak, Blibli, TikTok Shop, Amazon, eBay, AliExpress, Temu, Zalora, Carousell, OLX, Facebook Marketplace — each with its real logo and verified live URL; clicking one adds it as an Akun service (if not yet added) and opens it in its own tab with its own session. TikTok Shop uses the TikTok mark and Facebook Marketplace uses the Facebook logo — neither has a standalone logo file anywhere.

**v1.1.33 (new): Logos in every table + clean Gemini + real Claude Code sunburst + robot photo with blinking eyes + clickable agent modules.** **Logos everywhere, for real this time:** the Usage and CLI Tools tables (and Quota Tracker, Proxy Pools, Combos, compatible-endpoint and disabled-services tables) now show each service/tool's real logo next to its name, using the same logo resolution as the Dashboard — no service name anywhere in the app appears without its logo. OpenCode gets its real official mark (bundled as `assets/providers/opencode.svg`, verified against the opencode.ai favicon). **Gemini rebuilt:** the logo is rebuilt from the user's original image — the blue wash in the corner is removed, edges are defringed, and the star is centred on a square 256×256 transparent canvas (`assets/gemini.png` + `assets/providers/googlegemini.png`); the dead inline-SVG Gemini path (`P.gemini`) is deleted, so no old SVG can render anywhere. **All logos cleaned:** white backgrounds/halos are removed — Fireworks, iFlow and Together lose their opaque white backgrounds, Cerebras loses its white disc, Hyperbolic and Cohere are defringed, GLM's black square is filled to the frame corners so no white bits show at its edges; every logo is flat 2D with clean transparency on dark and light tiles. **Claude Code:** the wrong pixel-block SVG is replaced by the coral radial sunburst mark taken from the user's supplied Claude wordmark image (mark only — no "Claude" text, no black background), as a clean transparent PNG used in Providers, CLI Tools and the Claude Code agent page. **Robot agent:** the hand-drawn minimal face is replaced by the user's actual robot photo (`assets/robot-agent.png`, byte-identical to the supplied image) — big, whole and clearly visible in the centre of the n8n hub ring (ring enlarged to 300px) and on the agent cards, in its own layout slot, never tucked under a toggle. The glowing cyan eyes blink every ~4.5 seconds via a lightweight CSS keyframe animation (no heavy JS); when open, the photo is exactly the user's image. **Names never truncated:** provider card names wrap to a second line and reserve 44px for the toggle, so "Minimax (China)" reads in full instead of "Minimax (Chin..."; the same no-ellipsis rule applies to every card and table, including the Endpoint provider column. **Agent modules clickable:** MEMORY / TOOLS / VECTOR STORE (n8n), TERMINAL / FILE / GIT / MCP (Claude Code) and every other top module now open an honest detail view — real data from the store (account counts, linked services, official CLI install commands) and, where AkunHub has no such feature of its own (no built-in vector store, no embedded terminal, no MCP server manager), an honest note plus a link to the relevant service. No fake data anywhere. **Vivid style:** the Providers page feels warmer and more alive, in the spirit of the Endpoint Proxy / MAAM Web screenshot — a vivid orange accent (#f97316) for the active sidebar item, provider toggles, "Test All" and Add Compatible buttons and card hover, stronger card-vs-background contrast (lighter surfaces, more visible borders), and wider 2-column provider cards so names read in full. The blue→violet brand gradient stays for the main buttons (open account, save, active tab), and provider status stays honest ("N akun" / "Belum ada akun") — no copied "Terhubung".

**v1.1.32 (new): Real logos everywhere (vivid, HD) + Tab Sleep (faster app) + tidy Endpoint + readable grid names + AI Agent hubs.** **Logos:** Gemini is no longer a blank white square — it now uses the gradient 4-point star image supplied by the user (blue centre, red top, yellow left, green bottom), made transparent and bundled as `assets/gemini.png`, shown as an `<img>` in every menu; the same file backs the Gemini entries in Providers and Endpoint. OpenAI Codex now uses the real Codex product icon supplied by the user — the blue-purple gradient cloud with the white ">_" prompt (`assets/providers/codex.png`); the OpenAI Blossom stays only for the OpenAI/ChatGPT services that genuinely use the OpenAI mark. n8n uses the coral node-branch logo image supplied by the user (`assets/n8n.png`, #FF6D5A). Gmail now uses the true Gmail "M" (2020) file instead of a hand-drawn approximation; Instagram (2016 gradient logo) and Outlook (2018 icon) also use their official logo files. All logos are full-colour originals, sharp at tile size — no faded, monochrome-substitute, or blurry logo left — and the only inline gradient left (Dola) gets a unique id per render so it cannot collide with another logo on the page. **Colour scheme (v1.1.32, user-decided):** dark (default) main background #0f1115, sidebar #16181d, cards #1e2128, borders #2a2e38, text #e8eaed, muted #9aa0aa; light background #f5f6f8, sidebar & cards #ffffff, borders #e2e5ea, text #17181c, muted #6b7280; accent blue #3b82f6 with a blue→violet gradient (#3b82f6 → #8b5cf6) for primary buttons and highlights; active toggles stay teal #2dd4bf as on the Providers screen; success #22c55e, warning #f59e0b, danger #ef4444; logo tiles stay white #ffffff in both themes so the real logo colours never change. Brand colours of every service/logo are never altered — only the app chrome. The polish is cheap CSS only (gradients, shadows, 0.15s transitions) — no heavy JS animation — so the app stays light; Tab Sleep and background throttling are kept. **Update check:** "Check for Updates" now has a 30-second timeout, so the button can no longer get stuck on "Checking…" forever if the network hangs. A second stuck-button cause was also fixed: in a dev build (run from source, not installed) electron-updater resolves the check immediately with `null` and sends no event at all, which used to leave the button on "Checking…" forever — that case is now reported honestly ("Check for updates is only available in the installed app"). **Shutdown** is an action, not a page — the sidebar item asks for confirmation through a native dialog. **Tab Sleep:** background tabs now sleep after 15 idle minutes by default (changeable in Settings: Off / 5 / 10 / 15 / 30 / 60 minutes) — the tab's view is destroyed to free memory and CPU, but the tab stays in the strip with a ☾ mark and the login stays (the session lives in the partition, not the view). Click a sleeping tab to wake it — the page reloads and you are still logged in. There is also a "Sleep background tabs now" button in Settings and a "☾ Sleep this tab" action in each account's ••• menu, and hidden views are throttled so background tabs don't eat CPU. **Tab strip fix:** closing the last tab no longer leaves a ghost tab in the strip — the strip is now re-rendered when the viewer closes. **Endpoint page:** the table columns are now fixed — Provider fits its content, Base URL takes the flexible space, Status and Test sit tight on the right, instead of a wide empty gap. **Empty-services grid:** tiles are wider and names may wrap to two lines, so with 46 services (8 built-in + 38 presets added via "Add All") every name reads in full — "OpenAI Codex", not "O.". **Rows control:** the "Rows ↓" control now really works — cards are narrower (170px minimum) so more columns fit, and the label shows the effective rows when the window is too narrow for the setting. **AI Agent hubs:** a new "AI Agent" sidebar menu with five hub pages built in the same diagram pattern (agent in a glowing ring in the centre, models on the left, capabilities on top, integrations on the right, actions at the bottom): n8n (matching the supplied diagram — glowing robot head with antenna and blue eyes, OpenAI/Claude/Gemini on the left, MEMORY/TOOLS/VECTOR STORE on top, Slack/CRM/Database/Email/API/Docs on the right, EXECUTE ACTIONS below), Claude Code, OpenAI Codex, Gemini CLI, and Antigravity. Every status on these pages is real — account counts from the store, never a manually written "Connected" — and every button works: it opens the real service or account, adds a provider through the existing preset mechanism (e.g. DeepSeek), or opens the official site in an internal tab. Opening an account still shows the usual Chrome-like view with no sidebar.

**v1.1.31 (new): n8n added as a built-in service.** n8n (workflow automation) now appears in the AI tab on the Dashboard with its official logo (Simple Icons node glyph, brand pink) and opens https://app.n8n.cloud in its own tab with a separate login, like the other services.

**v1.1.30 (new): Empty services on the Dashboard are now a neat compact grid.** Services with no accounts (Flow, Suno, ElevenLabs, Claude, ChatGPT, …) no longer each take a full-width panel with an empty note — they are collected into one tidy grid of small tiles (logo, name, 0/100, +), styled like the Providers cards but tighter. Click a tile to add an account for that service. Services with accounts (Muse) are unchanged, and the grid hides while searching.

**v1.1.29 (new): Logos on the Endpoint page + the + button goes straight to the Dashboard.** Every row of the Endpoint table now shows the provider's real logo next to its name — the same local logo file as the Providers cards — so the page looks like the rest of the app instead of plain text. And pressing **+** (new tab) no longer opens the plain "New Tab" account list: it goes straight to the Dashboard (sidebar + account cards), while any tabs already open keep running in the background — switch back to them with the "Tab (N)" button in the dashboard toolbar. Minimizing a tab does the same (back to the Dashboard, tab keeps running). The old New Tab list page is gone. Links to another site from inside an account tab (for example Muse Settings → Meta Account) now open in a new tab inside the app with the same account session, instead of taking over the account tab — the chat tab stays untouched. Clicking a tab in the tab strip while on the Dashboard now correctly brings its viewer back (address bar included).

**v1.1.28 (new): Dark / light mode + real logos for all 40 presets + Providers screen with a single main sidebar.** There is now a **☀ Terang / ☾ Gelap** button in the dashboard toolbar, next to the zoom and Rows controls — tap it to switch themes. Dark mode stays as it is now and remains the default; light mode turns all of AkunHub's own UI (dashboard, account cards, tab strip, address bar including the zoom pill and proxy badge, all modals, drawer, ••• menu, toasts, and the New Tab page) into a comfortable light theme — dark text on a light background, with the teal accent darkened so it stays readable. The theme choice is **saved** and re-applied when the app opens, so you don't need to set it again after every restart. The theme only applies to AkunHub's own UI: account pages inside it (muse.ai, Gmail, etc.) keep looking the way each service renders them — AkunHub does not inject a theme into service pages. This version also completes the Tambah Layanan presets to **40 providers** (previously 38): **Minimax (China)** (China console, platform.minimax.cn) and **Alibaba** (Bailian console, bailian.console.aliyun.com), which were missing from the Providers screenshot, are now included — both with real Simple Icons logos, and their ids differ from Minimax Coding / Alibaba Intl / Alibaba Chat even though they share logo slugs. **All 40 presets now have real logos** (not initial letters): the logos are bundled in the app as local files (16 from Simple Icons, 17 from the providers' official sites, OpenAI from the official glyph) — so they show even offline, and the preset list in the Tambah Layanan modal is now a **card grid** like the Providers page in the photo (logo + name + honest status "0 akun" / "✓ Sudah ada"). **New Providers screen**: a single **left sidebar** is the main menu (Dashboard, Endpoint, Providers, Proxy Pools, Combos, Usage, Quota Tracker, MITM, CLI Tools, Console Log, Settings, Shutdown) — it looks like the Endpoint Proxy photo but branded AkunHub v1.1.28, with EN/ID language and theme buttons at the top right. Provider cards can be clicked (opens that service), toggled (turning one off hides it from the dashboard), and tested with **Test All** per section (a real reachability test against the official URL). There are also **Add Anthropic Compatible / Add OpenAI Compatible** buttons (a Name + Base URL + API Key form, with the key stored encrypted; the Terhubung status only appears if the test to the endpoint's /models succeeds). The other pages work for real: Endpoint (official API base URLs + test, with the honest note that AkunHub is not a local router — no localhost endpoint), Proxy Pools (account proxies + ON/OFF), Combos (create/open service combos), Usage (real account statistics), Quota Tracker (honest: quotas can only be checked on the provider's site), MITM (explanation: unavailable to protect TLS security), CLI Tools (official install commands to copy + documentation), Console Log (this session's app events), Settings (theme/Rows/zoom/language), Shutdown (quits the app). **Important: the account view does not change** — when an account is opened (e.g. Muse), it still looks like Chrome v1.1.27 (tab strip + address bar + zoom pill, no sidebar); back on the Dashboard, the sidebar appears again.
- **How to get it: press Cek Pembaruan in AkunHub v1.1.27.**

**v1.1.27 (new): Zoom inside accounts — Ctrl+scroll like Chrome + an always-visible zoom pill.** After entering a Muse account, the view can be enlarged/shrunk with **Ctrl + scroll up/down** (like Chrome), and **Ctrl + / Ctrl − / Ctrl 0** now also work inside accounts — previously those shortcuts silently did nothing once focus entered the account page, because the keystrokes went to the service page instead of the app. There is also a **"− 100% +" zoom pill in the address bar, next to the proxy badge**, always visible while an account tab is active: click −/+ for 10% steps, click % to reset to 100%. The pill updates immediately when zoom changes through any path (scroll, keyboard, dashboard toolbar button). Range stays 50–150% in 10% steps, saved, and the zoom level sticks when a tab is opened or when switching tabs.
- **How to get it: press Cek Pembaruan in AkunHub v1.1.26.**

**v1.1.26 (new): 38 preset providers in Tambah Layanan (40 in v1.1.28).** In the **+ Tambah Layanan** modal there is now a ready-to-use preset list from the MAAM video — grouped into OAuth (7), Free (4), API Key (26), and API Key Compatible (1). Tap a preset → name, AI category, official URL, and logo preview fill in automatically (still editable before saving). The **+ Tambah Semua** button adds all presets that don't exist yet at once — existing ones are skipped, so pressing it twice creates no duplicates. New services start at **0 accounts**, with no status of any kind. 19 presets have real logos from Simple Icons (verified to exist); the other 19 genuinely have no logo in Simple Icons, so they show an **initial letter** — not a fake logo. "Gemini" is not duplicated: its preset is named **Google AI Studio** (aistudio.google.com) because Gemini already exists among the built-in services; OpenAI uses platform.openai.com (different from ChatGPT), Anthropic uses console.anthropic.com (different from Claude). Typing these names manually also fills in the correct URL & logo right away.
- **How to get it: press Cek Pembaruan in AkunHub v1.1.25.**

**v1.1.25 (new): Free Proxy fully rebuilt + the ••• menu that ran off-screen can now scroll.**
- Free Proxy used to test only 6 random candidates from one raw list (ProxyScrape) — and most public free proxies are already dead, so it almost always failed for all of them with "Tidak ada proxy gratis yang merespons". Now: the main source is **Geonode** (which gives health data for each proxy: last checked, latency, uptime — the freshest & fastest are tested first), up to **30 candidates**, tested **5 in parallel** in isolated temporary partitions, with ProxyScrape + the GitHub list kept as fallbacks. The failure message is also more helpful (it says 30 candidates were tested and suggests Proxy Sendiri).
- The account ••• menu used to be positioned assuming a fixed height of 260px, even though it already had 10 buttons (~450px) — the bottom ran off the screen and the VPN/Logout/Delete options were unreachable. Now the menu position is calculated from its **real height & width**, and if it still doesn't fit, the menu can be **scrolled**.
- **How to get it: press Cek Pembaruan in AkunHub v1.1.24** — this is also the proof that the fixed update button works.

**v1.1.24: The Cek Pembaruan button finally really works — this is the most important fix.**
- The root cause was found: the update button could never work in any build (v1.1.13–v1.1.23), because AkunHub checked the repo from `package.json → build.publish` — while electron-builder **removes** the `build` field from package.json in the installed app. So in every installed build, the repo read as empty and the button always said "repo GitHub belum disiapkan", even though the releases existed.
- The fix: AkunHub now reads the repo from `app-update.yml` — the same file electron-updater reads — with package.json (in dev) and the hard-coded 369isme/AkunHub repo as fallbacks.
- **One last manual install is still needed:** the build you are using now (v1.1.19) carries that broken update button, so v1.1.24 cannot come in through the button. Download the v1.1.24 installer once from the Releases page, install as usual (accounts & logins are NOT lost — everything is stored separately in %APPDATA%\AkunHub), and from v1.1.24 onward every later update comes in through the **Cek Pembaruan** button.

**v1.1.23: Free proxy country can be chosen.** In Edit account → Koneksi → Free Proxy, there is a country dropdown (e.g. Indonesia, Singapore, United States) — the proxy searched for comes only from that country, and if that country currently has no free proxy, AkunHub says so honestly instead of silently using another country. The region follows the proxy that is found (detected from the exit IP). For VPN: country & region are chosen in the VPN app itself (e.g. pick the country server in Proton VPN), not in AkunHub — already explained in the modal.

**v1.1.22: Chrome-like tabs + Free Proxy ON/OFF per account + VPN Sistem per account.**
- Chrome-like tabs: **× on each tab** closes that tab, **+** adds a new tab, **middle-click** on a tab closes it, **Ctrl+W** closes the active tab, and **× at the top-right corner closes the window** (not a tab anymore). Hovering × turns red like Chrome.
- **Free Proxy per account, one-click ON/OFF** (account ••• menu or Edit account → Koneksi): when turned on, AkunHub looks for a public free proxy that is still alive and tests it — only one that actually responds is used, and its country is detected from the exit IP. Turning it off = back to direct. Honest note: public proxies are slow, can die at any time, and their owners can see the traffic — don't use them for anything sensitive. AkunHub has no proxy server of its own.
- **VPN Sistem per account:** AkunHub has no VPN server of its own — this mode means the account connects directly so that a free VPN app on Windows (Proton VPN / Windscribe) does the work; there are buttons to open their official sites. There is no fake "VPN aktif" label.

**v1.1.21: The tab strip no longer disappears when entering an account.** Before, once a Muse account was opened, the account page covered the tab strip — the **+ — □ ×** buttons at the top-right disappeared and tabs couldn't be closed. Now the account page starts below the tab strip, so the tab strip (with × on each tab and × at the top-right to close the active tab) is always visible, on the dashboard and inside accounts alike.

**v1.1.20: The update status only appears when there really is an update.** The status bar next to the **Cek Pembaruan** button is now left empty when there is no update, the repo is not configured, or the app is already the latest version — results only appear briefly as a toast, and only when you pressed the button yourself (not from the automatic check when the app opens). When there really is an update, the status bar still shows: "Update tersedia vX — klik Update", then the download progress %, then "Restart & Install".

**v1.1.19: Shrinking the window still keeps everything visible.** When the window is shrunk, everything adjusts and nothing disappears: the card grid reduces its columns so each card stays wide enough (not cut off), the dashboard toolbar (zoom, Baris ↓, Tambah Layanan) wraps to the next line when it doesn't fit, tabs in the tab strip shrink and the active tab is always scrolled into view, and the + — □ × buttons stay at the right end. Your Baris ↓ setting stays saved and is applied again once the window is enlarged.

**v1.1.18: Cards ordered downwards + a clear way to close a Muse tab.** Cards are now ordered **downwards per column** (column 1: 1, 2, 3, 4 → column 2: 5, 6, 7, 8 → column 3: 9, 10, 11, 12), no longer left-to-right per row. The card appearance stays exactly as before, and the grid stays centred. The number of cards downwards per column can be set with the **Baris ↓ − 4 +** control in the dashboard toolbar (range 2–12, default 4, clicking the number resets to 4) and is saved when the app is opened again. **Closing a Muse tab** now has 3 clear ways: the **×** on the tab is bigger and clearer, each account's **•••** menu has **"✕ Tutup tab akun ini"**, and the **Ctrl+W** shortcut. Closing a tab does not log the account out — the session stays saved. **The window can no longer get stuck off-screen:** if the saved window position makes the top bar (tab strip with + — □ ×) invisible, or the window is narrower than the screen so the laptop wallpaper shows on the right, its position and size are forced back inside the screen when the app opens. v1.1.17 has already been pushed and released (the installer is on GitHub); v1.1.18 is the next update, which will come in through the **Cek Pembaruan** button after v1.1.17 is installed.

**v1.1.17: Tambah Layanan — automatic logos.** The **+ Tambah Layanan** button in the dashboard toolbar: type a service name (e.g. CapCut) → the URL is guessed automatically, its official logo is looked up from Simple Icons and previewed in the modal right away. This applies to ALL services added, not just CapCut. If no logo is found, the service is still saved and shows its initial letter (or enter your own logo URL). Added services are saved in your account, can have accounts added like built-in services, and can be deleted with the ✕ button on their group (only when they have no accounts yet). v1.1.17 replaces v1.1.16 as the version to install manually one last time — v1.1.16 can be skipped.

**v1.1.16 (fix): Version bump after v1.1.15 failed in Actions.** v1.1.15 failed at the Verification step because `scripts/verify.js` in the repo was still the old version (it wasn't uploaded during the push — only 5 files were uploaded). This v1.1.16 is identical in content to v1.1.15, only the version number went up and the push guide was tightened: push ALL changed files, and make sure `scripts/verify.js` is included. This v1.1.16 is the one to install manually one last time.

**v1.1.15 (fix): GitHub account name changed to 369isme/AkunHub.** The user changed the GitHub account name from `369isme-create` to `369isme` — the owner has been replaced everywhere. Note: the already-pushed v1.1.14 contains the old owner, so this v1.1.15 is the one to install manually one last time, not v1.1.14.

**v1.1.14 (fix): GitHub repo changed to 369isme-create/AkunHub.** (That account name was changed again to `369isme` in v1.1.15.)

**v1.1.13 (new): Automatic updates via GitHub.** The **Cek Pembaruan** button in the dashboard toolbar (near the zoom − 100% +). When a new version is on GitHub Releases, click **Update** → download with % progress → click **Restart & Install**. The app also checks for updates itself when opened. Account data & login sessions in `%APPDATA%\AkunHub` are untouched during updates. **Important:** the repo is already configured to https://github.com/369isme/AkunHub (v1.1.15). Release v1.1.15 must be published through GitHub Actions (push tag `v1.1.15`), and this v1.1.15 is to be installed manually one last time — because the installed v1.1.13 still contains the wrong placeholder repo and the pushed v1.1.14 contains the old owner — see the full guide in `UPDATE-CARA-PAKAI.md` and `UPDATE_REPO.md`.

**v1.1.12 (fix): Full Chrome-like look (frameless).** The top bar that said AkunHub (the grey Windows title bar) was removed — the window is now frameless, the tab strip is the topmost element and sticks to the screen edge, exactly like Chrome: tabs on top, address bar below them, then the page content. AkunHub stays the app/window name and the taskbar icon. The **+ — □ ×** buttons in the tab strip still work (minimize, maximize/restore ❐, close tab), the window can be dragged from an empty area of the tab strip, double-clicking the tab strip still toggles maximize/restore, and buttons/tabs are not covered by the drag region (only empty areas can be dragged). The tab strip now stays visible all the time, including on the dashboard.

**v1.1.11 (fix): Maximize / Restore window.** The **□** button in the **— □ ×** group (tab bar, below the Windows title bar) works: one click → the window becomes maximized, filling the screen to the edges, while the title bar stays visible (not F11 fullscreen). When already maximized, its icon changes to **❐** (two stacked squares, clearly different) with the tooltip **Pulihkan ukuran jendela** — clicking it → the window returns to exactly the size and position it had before maximizing, because the windowed size is saved in `window-state.json`. Double-clicking the tab strip also toggles maximize/restore, like double-clicking a title bar. The □ button in the Windows title bar (topmost, grey) still works as usual.

**v1.1.10 (fix): Proxy indicator immediately clear & immediately updating.** As soon as a proxy is turned on (Edit Akun → Proxy → pick country/region → fill in the server → Save, or the toggle in the ••• menu), that account's card immediately — without a restart — shows a big status line **⬢ Proxy aktif → Indonesia — Jakarta** (example), its tab gets a green background with the **⬢ PROXY • ID** badge, and the address bar shows **⬢ Proxy • Indonesia — Jakarta**. When the proxy is turned off, all those indicators disappear from the card, tab, and address bar right away. The country shown is the country the user picked (proxy label), not an IP-detection result — AkunHub does not check the proxy server's public IP. If no country has been picked yet, it shows **Negara belum dipilih**, not a guessed country.

**v1.1.9 (new): Dashboard zoom** — a small **− 100% +** control in the dashboard toolbar (not in the top bar). Range 50–150%, 10% steps, default 100%. Zoom out: cards shrink and the grid gains columns (4 columns at 50–60%, 3 columns at 70–80%), so more accounts are visible at once; zoom in: cards get bigger (1 column at 140–150%). The zoom level is saved and stays the same when the app is opened again. Shortcuts: **Ctrl +** zoom in, **Ctrl -** zoom out, **Ctrl 0** reset to 100%, clicking the percentage number also resets. The active tab's content (the Muse page) is zoomed too, via setZoomFactor per WebContents — safe, each account's partition/session is untouched.

**v1.1.8 (fix):** the address bar was cleaned up — all six buttons removed: ← → ⟳, — minimize tab, ⏻ logout, and ↗ open in a new tab. The address bar is now only a URL box + proxy badge. Nothing was lost: minimizing a tab is replaced by clicking another tab / the + button (the old tab keeps running in the background), logout and open-in-new-tab moved to each account's ••• menu, and — at the top (the — □ × group) still minimizes the window to the taskbar.

**v1.1.7 (fix):** the ← → ⟳ buttons in the address bar are now always clearly visible, including in a New Tab — before, in a New Tab they were dimmed to the point of fading (opacity 0.35) so they looked missing, while the unimportant ones (— ⏻ ↗) stayed bright. Now the opacity of disabled buttons is raised to 0.75 and ← → ⟳ are no longer disabled in a New Tab.

**v1.1.6 (proxy distinction):** an account whose proxy is on is immediately visibly different — its card has a green frame with a **⬢ Proxy aktif** pill badge, its tab has a green background with a **⬢ PROXY** badge, the New Tab list has the badge too, and the address bar shows a **⬢ Proxy • Negara — Wilayah** badge while that tab is active. Accounts without a proxy look as usual.

**v1.1.5 (security):** device permissions (camera/mic/location/notifications) are all denied, tab navigation and popups are https-only, `<webview>` is blocked, dangerous file downloads (.exe/.msi/.bat/.ps1/.dll) are blocked, and `accounts.json` is encrypted with the OS safeStorage (DPAPI on Windows) when available. No security is 100% / unlimited — if the PC is already infected with malware, any session can still be stolen — but this is the maximum practical layering for a local app.

- **Tab strip above the viewer**, like Chrome: each account that is opened becomes 1 tab (service logo + account name + close × button). The active tab is clearly visible (teal accent). The **+** button at the right end opens a **New Tab**.
- **Opening an account no longer replaces the currently open tab** — that account opens as a new tab. If the same account is already open, its existing tab is activated instead (no duplicates). Clicking another tab = switching to that account, with sessions still separate per partition.
- **Address bar below the tab strip** (v1.1.8): only a URL box you can type into + Enter, and a proxy badge when that tab uses a proxy. There are no ← → ⟳, —, ⏻, ↗ buttons in the address bar. The **+** button in the tab strip opens a New Tab. The URL and tab title follow along as the page moves (navigation, link clicks, login redirects). Navigation is https-only.
- **New Tab**: a simple page inside the app — New Tab title, an account search column, and a quick list of all accounts. Clicking an account = opening it as a new tab. The **+** button in the tab strip opens a New Tab; from a New Tab, the **← Kembali ke Daftar Akun** button returns to the dashboard **without closing the tab** — the tab stays open and can be reached again through the **Tab (n)** button in the dashboard toolbar. From a New Tab, typing any https URL in the address bar opens that page as an internal browser tab.
- **Accounts can be "minimized" without being closed — tasks keep running.** Switching tabs **does not destroy, reload, or reset** the other tabs' views: an inactive tab stays alive in the background (its WebContentsView stays there, not destroyed, not reloaded), so whatever Muse 1 is working on keeps running while you open Muse 2, Muse 3, and so on. Go back to the Muse 1 tab at any time — the page shows exactly as you left it (position, chat content, running task), without starting over. How to "minimize" an account: click another account's tab, click the **+** New Tab button, or click the **+** New Tab button — the old account keeps running in its tab. The only things that close a tab are the **×** button on that tab or the **×** in the **— □ ×** group for the active tab. The standard Windows minimize button (**—** at the top-right corner) is also still there as usual.
- **Proxy per account.** 1 Muse AI can use proxy A, 2 Muse AI proxy B or no proxy — each doesn't mix with the others, because the proxy is applied to that account's partition/session only (`session.fromPartition(...).setProxy(...)` before the page loads). How to turn it on: click **•••** on the account card → **Edit akun**, check **Aktifkan proxy untuk akun ini saja**, pick the type **HTTP / HTTPS / SOCKS5**, fill in host and port (e.g. `127.0.0.1:8080`), pick a **country** (full dropdown of ±195 countries, searchable — Indonesia, Singapore, United States, Japan, Germany, etc.) then a **region** (for Indonesia: 38 provinces + major cities, e.g. DKI Jakarta, Jawa Barat — Bandung, Jawa Timur — Surabaya, Bali, Sumatera Utara — Medan; for other common countries: their main states/provinces, e.g. US: California, New York, Texas; Japan: Tokyo, Osaka; if the region isn't there yet, pick "Wilayah lain / isi sendiri" and write it yourself), Save. Quick way: click **•••** → **Nyalakan proxy** / **Matikan proxy** (if host/port hasn't been filled in yet, the app asks you to fill it in first in Edit akun). After the proxy is changed, that account's tab is reloaded so the new proxy is used. The account card shows a **Proxy aktif • Indonesia — Jakarta • http://host:port** marker when its proxy is on — that is a settings marker, not a login status. **Honest note:** the country & region list is complete, but **the proxy server comes from you** — AkunHub does not provide a proxy server for every country/region. Picking "Indonesia — Jakarta" alone does not create a proxy server in Jakarta; the host/port must come from a proxy you own / subscribe to (e.g. Clash / NekoBox / v2ray / another proxy provider). Proxies with username/password are not supported in v1.1 (there is no proxy password field, and proxy passwords are not stored). If the proxy is wrong or unreachable, that account's page will not open — check its host/port, then turn the proxy off.
- **Compact viewer (v1.1.8).** The address bar is only a URL box + proxy badge. Logout and Open in New Tab are in each account's **•••** menu. The tab-close button inside the tab strip is also a small **×**, clearly visible on the active tab / on hover, like Chrome.
- **Control group — □ × at the right end of the tab strip.** The order is exactly like Chrome: **—** minimize window (to the taskbar), **□** maximize / restore window (one click maximizes, another click returns to the previous size — its icon changes to **❐** when maximized), **×** closes the **active tab** (not the app). The **—** in the — □ × group = minimize the **window** to the taskbar. To hide a tab/account while its task keeps running, click another tab / the **+** button — the old tab stays open in the background. This group lives **inside the app** (the tab strip bar), it does not replace the real Windows title bar — the OS's own window control buttons (— □ × at the top-right corner) are still there and still work as usual. Quitting the app is still done via the Windows title bar / Alt+F4.
- **"Buka di Tab Baru ↗" — no longer the outside Chrome.** This button and the three-dot menu's **Buka di Tab Baru** now open the current page / that account as a **new tab INSIDE the app**, using the same account partition so the login session stays the same. There is no longer any button in the viewer that throws the user out to external Chrome. Tabs from an empty New Tab use a separate shared partition `persist:browser` — never mixed with any Muse/Gmail account partition.
- **Editing an account name through the three dots (•••) is fixed.** Before, the ••• menu could immediately close again on the same click, so Edit couldn't be used. Now clicking ••• really opens the menu: Buka di dalam aplikasi, Buka di Tab Baru, Edit akun, Tandai favorit, Logout sesi akun ini, Hapus. **Edit akun** opens a modal — the account name (e.g. "3 Muse AI") can be changed and saved; the new name shows immediately on the dashboard card, in the New Tab list, and in the viewer tab title if that account is currently open. Editing **does not change the account id** (e.g. `muse-03` stays `muse-03`) and **does not change the partition** (`persist:muse-muse-03` stays the same), so that account's login session is not lost / not mixed up. Email label, URL, and notes can still be edited.
- **Logos fixed (v1.1).** The Instagram logo used to show as an empty white box because its gradient (`url(#igGrad)`) was not defined inside the SVG. Now every gradient is defined inside its own SVG: Instagram (official diagonal gradient #FEDA75 → #FA7E1E → #D62976 → #962FBF → #4F5BD5), Gemini (official blue-purple-red), Dola, and Outlook. All 19 logos were audited: there are no more dangling gradient references.

## How to update from v1.0.0 to v1.1 (manual)

This app has no automatic updates. How to do it:

1. Close the AkunHub app if it is open.
2. Download the v1.1 zip, extract it, and overwrite the old folder at `C:\Users\ozi\Downloads\istana-virtual-windows` (or double-click `akunhub-build.bat` in that folder — this file checks the folder, runs `npm install`, then `npm run build`).
3. Run the new installer `dist\AkunHub-Setup-1.1.12.exe`.

**Data is safe, no need to log in again — automatic migration from the old name.** In v1.0.0 the data was stored in `%APPDATA%\Istana Virtual\`, while v1.1 (AkunHub) uses `%APPDATA%\AkunHub\`. When first run as AkunHub, the app checks: if `%APPDATA%\AkunHub\accounts.json` does not exist yet BUT `%APPDATA%\Istana Virtual\accounts.json` does, the app **copies** `accounts.json` AND the `Partitions\` folder from the old folder to the new one — the old folder is **left as a backup, not deleted**. Accounts and login sessions (including per-account proxies) move along.

**Honest note:** if the migration fails (e.g. the old folder was already deleted or is damaged), accounts can be added again and you can log in again — but **don't delete the `%APPDATA%\Istana Virtual` folder yet** before making sure AkunHub already shows all your accounts.

**Data is safe, no need to log in again.** Accounts and login sessions are not stored in the program folder, but separately in:

```
%APPDATA%\AkunHub\accounts.json
%APPDATA%\AkunHub\Partitions\persist-muse-muse-01
%APPDATA%\AkunHub\Partitions\persist-muse-muse-02
...and so on
```

Don't delete the `%APPDATA%\AkunHub` folder when updating. The only things that force a fresh login are pressing **Logout akun ini** or deleting that folder.

## Features

- Search accounts, add accounts (+ name, email label, notes, service URL), edit, delete with confirmation, star favorites, open/close service groups, `x/100` counters, statistics in the side menu, Cek Update button.
- **BUKA** opens the service inside the app as a **new tab**. Above the viewer there is a **tab strip** (one tab per account + a **+** New Tab button) and an **address bar** (only a URL box + proxy badge).
- Local storage in the Windows userData folder; no server, no cloud account, no data sent anywhere.

## How to install & run (Windows)

### Requirements

- Windows 10/11 64-bit.
- Node.js LTS 20 or 22 (download at https://nodejs.org — pick LTS, check "Add to PATH" during installation). Check in PowerShell: `node -v` and `npm -v` must show version numbers.

### 1. Install dependencies

Open PowerShell in this project folder, then:

```powershell
npm install
```

### 2. Run to try it (dev mode)

```powershell
npm run dev
```

or:

```powershell
npm start
```

The app opens. First try with 2 Muse accounts: click **BUKA** on 1 Muse AI, log in with email A inside the app, close the viewer, then click **BUKA** on 2 Muse AI and log in with email B. After that, switch back and forth between 1 and 2 — each one must keep showing its own account.

### 3. Build the .exe installer

```powershell
npm run build
```

The result is in the `dist/` folder, e.g. `AkunHub-Setup-1.1.12.exe` (NSIS installer: lets you pick the install folder, creates Desktop and Start Menu shortcuts).

Portable version (no installation, a single .exe file):

```powershell
npm run build:portable
```

### 4. Verify / lint

```powershell
npm run verify   # checks catalog, logos, partition isolation, fake-status ban
npm run lint     # node --check all JS files
```

## How to use for the first time

1. Open the app, pick the **AI** tab.
2. In the **Muse AI** group, click **BUKA** on **1 Muse AI**.
3. On the Muse page that opens **inside the app**, log in with email A as usual.
4. Press the **+** New Tab button to open a New Tab. Email A's session stays saved in its tab.
5. Click **BUKA** on **2 Muse AI**, log in with email B.
6. From now on, opening 1 Muse AI always shows email A, and 2 Muse AI always shows email B — no manual logout-login and no Chrome Profiles.
7. To add an account: press **+** on the service, fill in the name and email label, save, then BUKA and log in inside the app.
8. To log out of one account: open that account, press **Logout akun ini** in the viewer top bar.

## Honest limitations

- **Services can reject WebView.** Some services detect WebView/Electron and ask for extra verification, show a "browser not supported" page, or block login. That is the service's decision, not a bug in this app. Since v1.1 there is no longer any escape to outside Chrome from inside the app — every tab is an internal tab, so if a service rejects WebView, logging in inside the app really is impossible for that service.
- **Two-step login / passkey** may need an authenticator app on your phone; complete it inside the viewer as usual.
- **No sync between devices.** Account data exists only on this PC (userData folder). Moving to another PC = adding the accounts again and logging in again.
- **No update server.** The **Cek Update** button only shows the local version and says there is no update server. Check for new releases manually.
- **App icon** has been changed to the user's chosen AkunHub logo (Gradient A, teal to blue): `build/icon.png` (512×512) and `build/icon.ico` (16–256px), used as the window icon and the Windows installer icon.
- The `.exe` build **can only be built fully on Windows**. On Linux (this development VM) only logic and dependencies can be verified; the Windows installer is not tested end-to-end here.

## What has / has not been verified (2026-12-10, Linux VM — v1.1.0)

Already verified in this VM (v1.1.0, 2026-12-10):

- `npm run verify` — **all passed**: 19 services, order (TikTok after Facebook, Chrome last in Akun after Shopee), generic Chrome URL, 11 starter Muse AI accounts, SVG logos for all services, `persist:` partition per account, per-account logout (`clearStorageData`), login popups in the same view, no password field, no fake "Terhubung" status. New in v1.1: main uses a `Map` for many views, IPC activate/close/navigate/go-forward for tabs, the `viewer:tab-updated` event, account tabs are not duplicated, the ••• menu doesn't close immediately, editing a name doesn't change id/partition, Refresh per active tab, internal browser tab `persist:browser`, no more paths to an outside browser, and **all 19 logos audited: every `url(#...)` gradient reference has its definition in the same SVG** (Instagram, Gemini, Dola, Outlook, which used to dangle, are now defined).
- `npm run lint` (`node --check` all JS files) — **passed**.
- **Tab + menu + edit + refresh + internal tab + minimize + icon buttons + proxy + country/region logic test (jsdom, /tmp — not part of the project)** — **73/73 passed**: clicking ••• opens the menu and doesn't close it right away; Edit account changes "3 Muse AI" to a new name, id `muse-03` and partition `persist:muse-muse-03` stay the same, the name is saved via `persist()`; opening the same account twice only creates 1 account tab; opening another account adds a tab without replacing the old one; switching tabs back and forth 3x doesn't recreate views / reload / close other tabs; Refresh calls reload for the active tab only; Back/Forward per tab; the tab-updated event changes the address bar; Open in New Tab uses the same account partition; typing a URL in a New Tab opens a browser tab with `persist:browser`; Daftar from a New Tab doesn't close the tab; the Tab (n) button returns to the viewer with tabs intact; minimizing a tab moves the active tab to a New Tab without closing anything; — window calls minimizeWindow; □ calls toggleMaximize and its icon changes to ❐; × in the — □ × group closes only the active tab; all address bar buttons are small icons (≤2 characters) and have tooltips; the country dropdown has 198 countries and is searchable; Indonesia has 38 provinces; proxy muse-03 is saved (SOCKS5 127.0.0.1:1080, ID/Indonesia/DKI Jakarta), changing the country to SG resets the region, proxy muse-07 is different (US/California), opening an account carries its proxy, the ••• menu toggle turns the proxy off, and after closing and reopening, both accounts' proxies stay saved and are not mixed up.
- **Per-partition proxy test in real Electron (VM)** — **passed**: partition A `setProxy(http=127.0.0.1:18080)` → resolveProxy `PROXY 127.0.0.1:18080`; partition B direct → `DIRECT`; partition C SOCKS5 → `SOCKS5 127.0.0.1:11080`; after B is set to direct, A stays `PROXY 127.0.0.1:18080` (not mixed). This proves per-partition `setProxy` works — but with a dummy localhost proxy server (no real proxy server was listening); a real proxy with the user's own server has not been tested on Windows yet.
- **Old-name migration test in real Electron (VM)** — **passed**: a simulated old folder `%APPDATA%\Istana Virtual\` (accounts.json with 2 accounts + `Partitions\persist-muse-muse-01/02`) was copied automatically to the new `AkunHub\` folder when the app first opened — accounts.json copied in full (including account proxies), the Partitions folder copied, and the old folder stays there as a backup (not deleted).
- **Logo test (node + Electron screenshot, all 19 services)** — **passed**: each logoSVG returns an SVG containing a path/rect/circle, and the 4 gradient logos (Instagram, Gemini, Dola, Outlook) now have their gradient definitions. Before the fix, all four used `url(#...)` without a definition — Instagram showed as an empty white box. Screenshots rendering all 19 logos at 38px / 30px / 18px were inspected directly: every logo is recognizable at a glance (Gemini's sharp blue-purple-red gradient star, Instagram's gradient camera, full-colour Chrome, blue Muse M, TikTok, etc.) — none are blank white, cut off, or blurry.
- **Electron smoke test in the VM** (`xvfb-run`, 30 seconds): the app opens and runs with no JavaScript errors. The only output is VM environment noise (no DBus, no GPU); the process stopped because of the 30-second timeout limit, not because of a crash. The viewer layout (tab strip + address bar icons) was tested via a screenshot of the viewer page at 1024px wide: no buttons cut off, the address bar still has room for the URL box.
- **UI smoke test (jsdom, /tmp — not part of the project)** — **all passed**: 11 Muse AI cards with an 11/100 counter; searching "3 Muse" filters to 1 card; favorites are saved; BUKA on 2 Muse AI calls `openViewer` with `serviceId=muse`, `accountId=muse-02` (partition `persist:muse-muse-02`) and the viewer shows with a note about separate sessions; closing the viewer returns to the dashboard; the Media Sosial tab order is YouTube, Instagram, Threads, Facebook, TikTok; the Akun tab order is Gmail, Outlook, Proton Mail, Shopee, Chrome; adding a 12th account raises the counter to 12/100 with a stable id `muse-12` and no password field; there is no password input and no "Terhubung" text in the DOM.

Not yet verified:

- **Running the app (`npm run dev`) with a visible window and WebContentsView** — this VM is Linux without GPU/DBus; the window did open under Xvfb with no JS errors, but the viewer appearance (the Muse page inside the app) was not seen visually.
- **A real Muse task running for a long time in the background on Windows** — the "switching tabs doesn't destroy/reload views" logic has been tested in jsdom (openViewer/navigate/closeTab don't increase when switching tabs), but a real task running for hours in Muse 1 while Muse 2 is open has not been testable in the Linux VM.
- **The window — □ × buttons on Windows** — the minimize/maximize-toggle IPC and the □ → ❐ icon change have been tested in jsdom, but clicking those buttons in a real Windows window has not been tested.
- **Building the `.exe` installer (`npm run build`)** — electron-builder for the Windows target needs a Windows build (on Linux it needs Wine, which is not installed in this VM); **not run here**. Run `npm run build` on a Windows PC as described above.
- **Real login of 2 Muse accounts (A and B) in turns in the viewer** — needs real Muse accounts and login interaction on Windows; not tested yet. The isolation logic (separate partition per account) has been verified statically and through IPC smoke tests, but real A/B login proof can only come from testing on Windows.

## Project structure

```
istana-virtual-windows/
├── package.json          # Electron 34 + electron-builder
├── main.js               # Main process: window, partitions, viewer, storage
├── preload.js            # Safe bridge (contextBridge) to the renderer
├── renderer/
│   ├── index.html        # Dashboard + viewer
│   ├── styles.css        # Dark / teal theme
│   ├── renderer.js       # Dashboard & viewer UI logic
│   ├── services.js       # Catalog of 19 services + 11 starter Muse AI accounts
│   └── logos.js          # Original logos for each service (glyphs + official colours)
├── scripts/
│   └── verify.js         # Automatic checks (npm run verify)
└── README.md
```

## License

MIT. Each service's logos and trademarks belong to their respective owners and are used as-is as service markers.
