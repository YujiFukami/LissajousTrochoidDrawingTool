# Versioning Policy

This project uses Semantic Versioning style numbers: `MAJOR.MINOR.PATCH`.

## Rules

- `MAJOR`: incompatible behavior changes or major redesigns
- `MINOR`: new user-facing features, new tools, significant UI changes
- `PATCH`: bug fixes, wording fixes, SEO metadata fixes, small layout adjustments

## Release Checklist

1. Update `package.json` version.
2. Update `AppConfig.version` in `script.js`.
3. Update visible version text in `Top.html`.
4. Add a new entry to `CHANGELOG.md`.
5. Update `Version.html` if the user-facing release notes changed.
6. Run:

```powershell
npm run build
node --check script.js
node --check app.js
```

7. Commit and push.
