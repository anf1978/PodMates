# 173: Card pictures that stayed blank

Date: 2026-12-31

## Summary

The owner saw one card without its art in a charted deck. The likely cause is a picture that failed to load once and was then kept as
if it were good.

## What users see

A picture that fails to load is tried again the next time it is shown. Pictures saved before this change are dropped once and
fetched again as they are needed.

## How it works

- The service worker keeps pictures from `cards.scryfall.io` for 30 days. An ordinary image request hides its status, so the
  worker recorded errors as status 0 and stored them too. It now asks with CORS, which that server allows, and stores only
  status 200, in a new cache (`pm-card-art-2`). `prepareOffline()` deletes the old one.
- `fetchCardImageUrl()` remembered a failed lookup as "no picture" until the page was reloaded. Only a real "not found" is remembered now.

## Testing

- New `card-art.test.ts`: a failed lookup is asked again; a card that does not exist is not.
- In a browser with the built site, one picture was made to fail once. With the old settings it stayed blank after two reloads and was
  never asked for again; with the new ones it showed the next time.
- The app's batch lookup found a picture for every playable card tried (the most played cards and every two-sided or accented name).
- Not confirmed on the owner's phone. To try it: accept the "New version available" banner, then open the same deck again.

## Risks and rollback

Pictures are downloaded again once. Revert the commit to undo it; both cache names are in `scripts/sw-kill-switch.js`.

## Related

`011`, `168`.

Later changes: 175
