# 091: Clearing all Chronicles needs a second Steward's agreement

Date: 2026-12-06

## Summary

**Clear Chronicles** deleted every entry in a pod's shared journal as soon as one Steward confirmed. That history
belongs to the whole pod, so the owner asked that no Steward can clear it alone. Now one Steward asks, and a
different Steward (the leader or a Co-Steward) has to agree before anything is deleted.

## What users see

- **Clear Chronicles** (a Steward, pod with two or more Stewards) confirms "Ask another Steward to agree…?
  Nothing is deleted until they agree." and opens a request.
- A Steward in a pod with no Co-Steward gets the toast "Clearing all Chronicles needs a second Steward to agree.
  Make a podmate a Co-Steward first." Non-Stewards keep the existing "Only the pod's Stewards…" toast. Guests
  still get the sign-in dialog.
- While a request is open, everyone in the pod sees "<name> asked to clear all Chronicles on <date>. Another
  Steward has to agree before anything is deleted." under the journal.
  - The asker sees **Withdraw request**.
  - Every other Steward sees **Agree and clear** (confirmed: "This cannot be undone…") and **Decline**.
  - Other members see no buttons.
- A request expires after 7 days, or as soon as its Steward stops being a Steward; the button then comes back.

## How it works

- `src/services/cloud/chronicle-clear.ts` (new) replaces `clearAllChronicles` in `chronicles.ts`.
  - `requestChronicleClear` checks the caller is a Steward and the pod has at least two, then writes the new
    optional field `chronicleClearRequest: { byUid, byName, at }` on `pods/{podId}` (merge).
  - `approveChronicleClear` needs a live request from a **different** Steward, deletes every
    `pods/{podId}/chronicles` document, then removes the field.
  - `cancelChronicleClear` (withdraw or decline) removes the field for any Steward.
  - `liveClearRequest()` ignores an expired request (`CLEAR_REQUEST_TTL_MS`, 7 days) or one whose Steward stepped
    down; `podStewards()` is the leader plus `coLeaderIds`.
- `PodDoc` gains `chronicleClearRequest?`. No existing path or field changes.
- `src/features/chronicles/clear.ts` (new) holds the actions and the `#chroniclesClearArea` template;
  `refreshCloudChroniclesCache` also reads the pod document for the request and the Stewards.
- **The gate lives in the app.** The Firestore rules are unchanged: any member may update the pod document, and
  Stewards and participants can still delete entries one at a time, as before. A rules change to enforce this
  server-side is a separate human decision (rules are never deployed from a session).

## Testing

- `src/services/cloud/chronicle-clear.test.ts`: non-Steward and lone-Steward requests refused; request written;
  self-approval refused with nothing deleted; a second Steward's approval deletes entries and the request;
  decline keeps entries; expired and stepped-down requests ignored.
- `src/features/chronicles/chronicles.test.ts`: button, lone-Steward toast, request confirm, own request
  (Withdraw only), another Steward's request (Agree after confirm), member view without buttons.
- `firebase/rules.test.ts`: Stewards can write and remove the field; a `SECURITY:` expected failure records that an
  ordinary member can write it too (`firebase/coverage.md`).
- `tests/e2e/chronicles.spec.ts` unchanged: the guest button still opens sign-in and gets focus back.
- No engine or golden change.

## Risks and rollback

A member editing the pod document by hand could write a request, but it still needs a second Steward to agree in
the app. If the approving client stops halfway, some entries are deleted and the request stays open, so agreeing
again finishes the job. Revert with `git revert <sha>`; a leftover `chronicleClearRequest` field is then ignored.
Cleared entries are not restored by a revert.

## Follow-ups

- Server-side enforcement (rules that refuse bulk deletes or non-Steward requests) needs a rules change and a
  human-run deploy.
- No bell notice tells the other Stewards about a request yet; they see it in Chronicles & Stories.

## Related

`017` (Chronicles), `firebase/coverage.md`.
