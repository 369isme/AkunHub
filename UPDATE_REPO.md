# UPDATE_REPO.md — GitHub repo for auto-update

AkunHub auto-update (v1.1.17) fetches updates from **GitHub Releases** in this repo:

**https://github.com/369isme/AkunHub** (public)

## Configuration (already changed, no need to change again)

The only place the configuration lives is **`package.json`** → `"build"` → `"publish"`:

```json
"publish": {
  "provider": "github",
  "owner": "369isme",
  "repo": "AkunHub"
}
```

| Field | Value |
|---|---|
| `owner` | `369isme` (the user's GitHub account — previously `369isme-create`, renamed by the user on GitHub on 2026-12-10) |
| `repo` | `AkunHub` |

## Honest notes

- The repo is **public**: auto-update works without any extra token. The consequence: **AkunHub's source code can be seen by anyone** on GitHub.
- If `owner`/`repo` are changed to a different repo later, releases must also be published in that new repo, and the installed version must already contain the new configuration — otherwise the Update button will fail the update check with an honest message.
- The full release steps are in **`UPDATE-CARA-PAKAI.md`**.
