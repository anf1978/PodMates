# 104: The logo and favicon are files, not text inside the page

Date: 2026-12-08

## Summary

`index.html` carried the header logo (a 260×260 JPEG) and the 64×64 favicon as base64 text. Base64 is a third
bigger than the image itself and doesn't gzip, and an image inside the page can't be cached on its own. Both are
now files in `public/`, byte-for-byte the same images. The page's code count drops from 514,761 to 485,712 gzip
bytes (−29,049).

## What users see

Nothing changes: the same logo and tab icon. The page itself is smaller. The logo, now a separate download, is
cached, so later visits skip it, and its width and height are set, so nothing shifts while it loads.

## How it works

- `public/podmates-logo.jpg` (18,444 bytes) and `public/favicon-64.png` (8,126 bytes) were decoded from the old
  data URLs. `index.html` was edited in place to point at them.
- `vite.config.js`: Workbox `includeAssets` adds `*.jpg`, so the logo is precached with the icons and still shows
  offline. The favicon is matched by the existing `*.png`.
- The content security policy already allows images from `'self'`.
- The budget counts JS, CSS and HTML, so the images no longer count (`docs/deploy.md` says so). On the wire they're
  still smaller than before: 26,570 bytes of image against about 26,800 gzip bytes of base64.
- `CLAUDE.md` rule 10 and the build docs no longer describe base64 lines in `index.html`.

## Testing

- `npm run build`: both files are in `dist/` and in the service worker's precache list. `npm run budget`: 485,712
  code bytes.
- Chromium against the built preview: the logo loads (260 px wide) and the favicon serves; no console errors.
- `tests/*.test.ts` (static shell, CSP).

## Risks and rollback

Roll back with `git revert`.

## Follow-ups

None.

## Related

`102`, `103` (the other savings).
