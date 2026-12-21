# Catalog reference photographs

The source registry is `src/services/catalogPhotos.json`. Assets are stored in
`public/images/catalog/` and bundled by Vite. Attribution is available in the
site footer and on service detail pages. Official-source photographs are not
automatically free to republish. See `public/images/catalog/SOURCES.html` and
obtain permission before a public/commercial release.

`src/services/catalogMedia.js` maps only explicit development sample IDs.
Photos of transport operators are not proof of the vehicle for a departure.
Destination photos for diving/kayaking/combo products do not verify a supplier.
The airport transfer has no verified supplier image and deliberately shows an
unavailable-photo state. Prices, schedules and room inventory remain test data.

## Local database update

Run `node scripts/update-local-catalog-photos.mjs` after starting the API.
The script permits only localhost, backs up changed records in the ignored
`catalog-backup.local/` directory, and updates only recognized `local-sample-*`
records with known legacy/local catalog images. Uploaded/custom images and
other services are preserved. A second run should update zero rows.
`SEED_PASSWORD` can override the existing local test-account password.

## Verification

- `node --test scripts/catalog-photos.test.mjs`
- `npm run build`
- `node scripts/check-catalog-photos.mjs` builds an ignored contact sheet.

The optional download/contact-sheet scripts use Sharp. Set `SHARP_MODULE` to
an installed Sharp module path when it is not installed in this project.
To refresh one source: set `PHOTO_KEYS` to its registry key and run
`node scripts/download-catalog-photos.mjs --force`. Inspect the photograph
before assigning it: source sites sometimes return marketing posters instead.
