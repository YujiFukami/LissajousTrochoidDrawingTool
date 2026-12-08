# Versioning Policy

This project uses Semantic Versioning style numbers: `MAJOR.MINOR.PATCH`.

## Rules

- `MAJOR`: incompatible behavior changes or major redesigns
- `MINOR`: new user-facing features, new tools, significant UI changes
- `PATCH`: bug fixes, wording fixes, SEO metadata fixes, small layout adjustments

## Release Checklist

1. Update `package.json` version.
2. Sync `package-lock.json` with `npm install --package-lock-only --ignore-scripts`.
3. Update `AppConfig.version` in `script.js`.
4. Update visible version text and `softwareVersion` in `index.html`.
5. Add a new entry to `CHANGELOG.md`.
6. Update `Version.html` if the user-facing release notes changed.
7. Run:

```powershell
npm run build
node --check script.js
node --check app.js
```

8. Commit and push.
9. Deploy to Cloudflare Pages with `npm.cmd run deploy`.
