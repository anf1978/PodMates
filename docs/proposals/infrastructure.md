# Proposal: the next level for PodMates' infrastructure

Status: **open**, for the owner to decide ([section 9](#9-decisions-for-the-owner)). Written 2026-12-30 from the code on that
date, and extended on 2026-12-31 with the comparison of hosts and the pod access design. Nothing here is agreed or built.

## 1. The short answer

**The goal** (from the discussion on 2026-12-30): leave GitHub Pages and open PodMates to people outside the group.

**Move the site to a new host, add a small server beside it, and tighten who can read what before inviting anyone.** The app
itself does not need a rewrite, and most of it should stay in the browser.

- **Where should the site live?** On Cloudflare, under PodMates' own domain ([section 5](#5-where-the-site-should-live)).
- **Which companies?** Google (Firebase, as now) for accounts, data and the small server, and Cloudflare for the site. Moving to
  Azure or Supabase was looked at and is not needed ([6.3](#63-why-not-azure-or-supabase)).
- **Should features run on a server through an API?** Mostly no. Deck analysis is better in the browser: it is free, private,
  works offline and needs no account. A server is worth having for three kinds of work: deciding **who may do what** in a pod,
  doing things **while nobody has the app open**, and **adding up** a pod's history once instead of on every phone.
- **Should features use proper server storage?** They already do. Decks, pods, Gatherings, Chronicles and trades are in Firestore,
  a real server database. The plan does not use it more: it reads **less**, and adds a backup and stricter rules.

**Three problems should not wait for this plan:**

1. **One failed download can erase PriceScry's whole price history.** Details in [3.1](#31-data-that-could-be-lost).
2. **Nothing in the repository backs up players' data.** Unless a backup was set up in the Firebase console, a bad write or a
   mistake there cannot be undone.
3. **The database trusts any signed-in account too much, and the app lets anyone sign up.** Details in
   [3.2](#32-is-it-safe-for-the-app-to-talk-to-the-database-directly), and the fix in [6.2](#62-who-may-see-and-change-a-pod).

## 2. What is there now

| Part             | Today                                                                                          | Verdict                                   |
| ---------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------- |
| App              | Static site on GitHub Pages, installable, works offline                                        | Keep the app, change the host             |
| Accounts         | Firebase Auth                                                                                  | Keep                                      |
| Database         | Firestore, called directly from the browser; the security rules are the only server-side check | Keep, with a server for a few actions     |
| Live updates     | Firestore listeners (Gatherings, the bell)                                                     | Keep: an API would have to rebuild this   |
| Deck links       | One Cloudflare Worker, pasted in by hand                                                       | Keep, but deploy it from the repository   |
| Weekly card data | GitHub Actions → `data` branch → the site                                                      | Keep                                      |
| Prices           | GitHub Actions → `pricescry-data` branch, rebuilt and force-pushed daily                       | Make safe now; move to file storage later |
| Errors           | Written to the player's own browser console                                                    | Nobody sees them: collect them            |

The code is well placed for this. Only `src/services/cloud/` talks to Firebase, so an action can move to a server without its
screen changing. The engine has no browser code in it, so it can run on a server when that is useful.

## 3. What is wrong or missing

### 3.1 Data that could be lost

- **PriceScry's history has one copy and an unsafe update.** `pricescry-daily.yml` downloads the existing history, adds a day and
  force-pushes the result as a single commit. If that download fails for any reason, such as a network fault, the job treats it
  as "No data branch yet -- this run starts the history", carries on with an empty folder, and overwrites the branch with one day
  of prices. The branch keeps no earlier version to go back to.
- **The same job is close to its time limit.** It stops at 45 minutes and publishes in its last step, so a run that goes over
  loses that day. Of its last 12 runs, four took more than 42 minutes. GitHub also started them 6 to 10 hours after the scheduled
  time.
- **No Firestore backup is recorded** in the repository or in [console-settings.md](../../firebase/console-settings.md). "My Data"
  is a file each player downloads themselves, and it holds saved decks only.

### 3.2 Is it safe for the app to talk to the database directly?

**The design is sound; today's rules are not strict enough.** Firebase is made for browsers to talk to the database. Google checks
every request against the [security rules](https://firebase.google.com/docs/rules/rules-behavior) on its own servers, and nobody can
skip that by changing the app. The Firebase key in the code is an address, not a password. So the rules are the lock, and an API
with the same loose checks would be no safer.

Firebase itself warns against rules that only ask
["is this person signed in?"](https://firebase.google.com/docs/firestore/security/insecure-rules), and several of ours do. Anyone can
create an account, so today a stranger who writes their own requests can:

- read every pod, its members and its invite code;
- add themselves to any pod, then read its battles and Gatherings;
- once in, make themselves its leader, and then delete it;
- read players' decks that are not marked secret.

[coverage.md](../../firebase/coverage.md) lists the gaps, each with a test. BL-8 parks them until outsiders are invited. **Some can
be closed with rules alone; others cannot be closed neatly without a server:**

- **Joining needs an outsider to read the pod.** The app finds a pod by searching for its invite code, so the rules let every
  account read every pod.
- **Deck sharing trusts a list each player writes about themselves** (`podIds` on their own account). A player can add a pod they
  are not in. A player who was removed keeps access until their own app corrects the list, and no Steward can correct it for them.
- **Actions with several steps can stop halfway.** Joining, leaving, handing over a pod, deleting one (BL-3) and clearing
  Chronicles are all separate writes from one phone. The two-Steward check on clearing exists only in the app.

**Three smaller gaps** that BL-8 and coverage.md do not list:

- **Invite codes never expire,** and removing a player does not change the code, so they can rejoin with the old one.
- **An email address can become a public name.** `actorName()` in `src/services/cloud/shared.ts` uses the email when an account has no
  display name. The sign-up form asks for a name, so this should be rare, but any signed-in account can read a pod's member list.
- **Decks are shared with every pod their owner is in.** That is how the app was designed, not a fault, but players may not expect it
  once they are in pods with people they know less well.

### 3.3 Things that only happen while someone has the app open

- **Linked decks do not update by themselves.** `refreshLinkedDeck()` runs only from the **Refresh** button in My profile, although
  the overview says linked decks are "kept in sync".
- **No notice reaches a closed phone.** The bell is in-app only, so an invitation to a game night waits until the player next looks.
  BL-17 (a weekly digest) was dropped for this reason.
- **Badges** are worked out by each player's own app, now and then, from their full history.

### 3.4 Work every phone repeats

Chronicles, the pod profile, the Deck Log and the background badge check each read **every battle a pod has ever logged**.

Take a pod of 8 players with 20 shared decks each and 200 battles. Opening MyPods and then the pod's profile costs about **900
database reads**, counted from the code, not measured on the live project. Firestore's free allowance is
[50,000 reads a day](https://firebase.google.com/pricing), so about 55 visits like that. At the app's limit of 1,000 battles per
pod it is about 3,300 reads, or 15 visits. On the free plan the social side then stops until the next day; on the paid plan it
costs very little. **For one group this is fine. For ten it is not,** so the reads come down before the app opens up (stage 3).

### 3.5 Running it

- **Nobody hears about errors.** `report-error.ts` was written with "a future remote adapter" in mind, but there is none.
- **Every green push goes straight to real players and real data.** There is no test copy of the Firebase project. That is
  acceptable for a website that can be rolled back, and much less so for a server that changes data.
- **The rules and the Worker are pasted in by hand,** so the live copy can drift from the repository. That happened with the Worker
  (`124`).
- **Players cannot delete their account** or everything stored about them.
- **The address belongs to GitHub.** `anf1978.github.io` cannot move with the site, so every person who joins before the move has to
  move too.

## 4. Every area, one by one

"API" means code on a server that the app calls. "Server storage" means the data lives there and not only on the phone.

### 4.1 Move some work to a server

| Area                                 | API?      | Server storage?     | Why                                                                                                                                                         |
| ------------------------------------ | --------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pods:** join, leave, roles, delete | **Yes**   | Already             | The strongest case: it closes the gaps in 3.2, and each action either fully happens or does not. Renaming and other simple edits stay direct.               |
| **Clear all Chronicles**             | **Yes**   | Already             | The two-Steward check becomes real.                                                                                                                         |
| **Linked decks**                     | **Yes**   | Already             | A nightly job is the only way they stay current without a tap. Needs the sites' consent first (section 8).                                                  |
| **Notifications**                    | **Yes**   | Partly              | Push needs a sender. Read and muted state is per device today; storing it on the account would let the bell agree across devices.                           |
| **Pod statistics**                   | **Yes**   | **Add** a summary   | A server updates one summary per pod when a battle is logged. Screens then read one document instead of the whole history.                                  |
| **PriceScry prices**                 | **Later** | **Move** out of git | File storage keeps old versions. An API could return one card's price; today each lookup downloads a file of about 180 KB on average that holds many cards. |
| **PriceScry password**               | **Later** | –                   | Only a server can really lock it, and only if the data also leaves the public branch. Worth it only if the owner wants it private.                          |
| **Error reports**                    | **Yes**   | **Add**             | A very small endpoint that takes the already anonymised record.                                                                                             |
| **Account deletion**                 | **Yes**   | –                   | It has to remove data across many places, including pods.                                                                                                   |

### 4.2 Already on proper server storage: leave as they are

| Area                             | API?  | Why                                                                                                                                                                 |
| -------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Saved decks, Deck Log, notes     | No    | A player writing their own data is what Firestore rules do well. A stored score per deck would speed up pod screens, but every engine change would have to redo it. |
| Gatherings (seats, RSVPs, live)  | No    | Live listeners already sync a table in about a second. An API would be slower.                                                                                      |
| Chronicles: logging, rating      | No    | Simple writes. The server reacts to them (statistics, notices) and is not in the way.                                                                               |
| Trades and Ledger                | No    | Private to one player. Only the price lookup would change.                                                                                                          |
| Impact cards, Spoiler Bait votes | No    | Small and simple.                                                                                                                                                   |
| Badges and awards                | Later | A player can forge their own badges, but nothing depends on them. Move them only when the pod summary exists.                                                       |
| Profile, avatar, sign-in         | No    | Firebase Auth is the server. Copying a name into each pod could move to the server later.                                                                           |

### 4.3 Stay in the browser

| Area                                                   | API? | Server storage?   | Why                                                                                                                                                                                   |
| ------------------------------------------------------ | ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Deck chart and the engine**                          | No   | No                | A typical deck takes about 30 ms to analyse on a desktop, less than most trips to a server. Moving it would end offline and account-free charting and add a bill that grows with use. |
| Pod Comparison, Matchup lab                            | No   | No                | Same engine. Matchup lab is the heaviest; if it feels slow on phones, a web worker is the fix, not a server.                                                                          |
| Deck crafter, deck form, Try a deck, View deck, export | No   | No                | The card data is already on the phone. Drafts are meant to be local.                                                                                                                  |
| Scan cards                                             | No   | No                | "Photos never leave the browser" is a promise worth keeping. Pin the OCR library (BL-4).                                                                                              |
| Table mode                                             | No   | No                | One phone, one table. It must work with no signal.                                                                                                                                    |
| Mana Maelstrom, War of the Guilds                      | No   | **Only for BL-9** | Fine on one phone. A game shared by several phones needs Firestore, and War of the Guilds' secrets then need a server to deal them.                                                   |
| Card pictures                                          | No   | No                | [Scryfall forbids proxying its data](https://scryfall.com/docs/api). A better step: put each card's picture id in the weekly card data, so the app skips the lookup.                  |
| Themes, background lands, tutorials                    | No   | Optional          | Could follow the account between devices. Nobody has asked.                                                                                                                           |

## 5. Where the site should live

**Recommended: Cloudflare, under PodMates' own domain, bought from Cloudflare.** Both real options can set security headers and
publish test versions, which GitHub Pages cannot do here. The difference is what happens when many people come.

| Option                                              | For                                                                                                                                                                                                                                                                                                                | Against                                                                                                                                                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cloudflare Workers static hosting** (recommended) | [Requests for site files are free and unlimited](https://developers.cloudflare.com/workers/platform/pricing/), with no charge for data sent; the owner already has an account for the deck links Worker; [headers](https://developers.cloudflare.com/workers/static-assets/headers/) and a test address per branch | The domain has to be managed at Cloudflare; a second company beside Firebase                                                                                                                            |
| Firebase Hosting                                    | Same project as the accounts and database                                                                                                                                                                                                                                                                          | [10 GB a month free, then $0.15 per GB](https://firebase.google.com/docs/hosting/usage-quotas-pricing). A first visit that charts a deck may download up to 3.5 MB, so that is about 3,000 new visitors |
| Stay on GitHub Pages with an own domain             | Least work                                                                                                                                                                                                                                                                                                         | No headers or test versions, a [soft limit of 100 GB a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), and not the goal                                 |

**The domain.** The owner chooses the name and buys it in the Cloudflare account that already runs the deck links Worker, so that the
site, the Worker and the address are in one place and belong to the owner. Cloudflare sells domains
[at cost](https://www.cloudflare.com/products/registrar/); a .com is usually about $10 to $15 a year. The catch is that a domain bought
there [must use Cloudflare's nameservers](https://developers.cloudflare.com/registrar/faq/), which this plan needs anyway. Turn on
auto-renew, and avoid Wizards' trademarks in the name. **The domain should be the only regular cost of the Cloudflare side.**

**The app is ready to move.** Its paths are relative, so the same build works at any address. What changes around it:

| What                         | Change                                                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Deploy workflow              | Its last step sends `dist/` to Cloudflare. The check that only commits with green CI go live stays. Needs one Cloudflare key stored in GitHub |
| Firebase console             | Add the new domain to the authorised domains **first**, or Google and Yahoo sign-in fail there                                                |
| Deck links Worker            | Allow the new address, or link imports fail                                                                                                   |
| Security policy              | Also send it as a header, so that other sites cannot put PodMates in a frame                                                                  |
| Tests, docs, `ci-status.mjs` | The new address                                                                                                                               |
| **Stays on GitHub**          | The code, CI and the data jobs. PriceScry's prices are still read from a GitHub branch until stage 5                                          |

**Moving the players.** Both addresses can run side by side, because accounts, decks and pods are in Firebase and not on the site.
Afterwards the old address shows a short "PodMates has moved" page that passes invite links on, and switches off the old installed
app (`scripts/sw-kill-switch.js` already does that part). Players sign in and install once more. **Games in progress, drafts, theme and
tips are stored on the phone per address, so they do not move.** Announce it, and don't switch on a game night.

## 6. Where the server should run

**Recommended: Cloud Functions in the existing Firebase project,** in the same region as the database. The site can still be on
Cloudflare: the app reaches Firebase the same way from any address. Two companies is a common arrangement, and they barely touch:
Cloudflare delivers the app, and the app then talks to Firebase directly. If Firebase is down, deck charts and Table mode still work.

| Option                            | For                                                                                                     | Against                                                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Cloud Functions** (recommended) | Knows who is signed in; can react when a document changes; same language, emulator and project as today | Needs the pay-as-you-go plan (Blaze) and a payment card                                                                       |
| More Cloudflare Workers           | Already used; free plan needs no card                                                                   | Cannot react to Firestore changes; sign-in and admin access built by hand; the free plan's 10 ms of CPU cannot run the engine |
| Supabase or Azure                 | A SQL database is better at statistics across pods, search and rankings                                 | Every repository, rule, test and live listener rewritten, and all player data moved ([6.3](#63-why-not-azure-or-supabase))    |
| Our own server for everything     | Full control                                                                                            | Something to keep running and patch, from a phone. Loses offline use                                                          |

**Cost.** The project can stay on Firebase's free plan (Spark) only without backups and functions; both need Blaze. Moving
to Blaze changes how Firebase is paid for, not how much is used. It keeps the same free Firestore allowance and
includes
[2 million function calls a month](https://firebase.google.com/docs/functions/faq-and-troubleshooting) and three scheduled jobs. One
group should stay inside that, apart from a small charge for backup storage. Budget alerts
[warn but do not stop spending](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), so also limit how many
copies of each function may run, and switch on Firebase's spend cap for functions if the console offers it.

With many more players it stays small: 1,000 pod visits a day at today's 900 reads each would be very roughly $8 to $15 a month,
depending on the region, and stage 3 cuts the reads.

```mermaid
flowchart LR
  subgraph Browser["Browser: unchanged"]
    UI["Screens + engine<br/>offline, no account needed"]
  end
  UI -- "own decks, Gatherings, Chronicles<br/>(direct, live)" --> FS[(Firestore<br/>stricter rules + daily backup)]
  UI -- "join, leave, roles, delete, clear" --> FN["Cloud Functions<br/>(new)"]
  FN --> FS
  FS -- "a battle or notice was written" --> FN
  CR["Nightly schedule"] --> FN
  FN -- "push" --> PH["Players' phones"]
  FN -- "linked decks" --> CW["Cloudflare Worker"] --> AX["Archidekt / Moxfield"]
  GHA["GitHub Actions<br/>tests, card data, prices"] --> ST["Cloudflare<br/>site, later prices"]
  ST --> UI
```

### 6.1 How a function knows who is calling

It is TypeScript in a `functions/` folder of this repository, and it uses the accounts PodMates already has. Players do not sign up or
sign in again.

1. The player signs in with Firebase Auth, as now. Firebase gives the app a signed token that proves who they are.
2. The app calls a function such as `joinPod`. The Firebase library sends the token with the call.
3. Firebase checks the token before our code runs, so the function gets a user id that cannot be faked.

**That leaves two separate locks.** The rules guard what the app reads and writes directly. They do **not** apply to functions, which
use the project's own admin access, so every function must check for itself that the caller may do what they ask. Keep functions few and
small, and test each one with a caller who should be refused.

### 6.2 Who may see and change a pod

**The principle: only the server changes who is in a pod, and every read checks that membership.** Nobody can add themselves, so a
valid invite is the only way in.

| Data                                     | Who may read                           | Who may change                                                   |
| ---------------------------------------- | -------------------------------------- | ---------------------------------------------------------------- |
| The pod and its member list              | Members (**today: any account**)       | **Server only,** except the simple edits below                   |
| Pod name; a member's own name and avatar | Members                                | Directly: Stewards for the pod's name, each member for their own |
| Invite code                              | Members                                | **Server only**                                                  |
| Chronicles, Gatherings, activity         | Members (already so)                   | Members, directly, as now                                        |
| `podIds`, the list on a player's account | That player                            | **Server only** (today: the player)                              |
| Decks not marked secret                  | Players who share a pod with the owner | The owner (a podmate's view still adds to the view count)        |
| Secret decks, trades, linked decks       | The owner (already so)                 | The owner (already so)                                           |

**Joining.** The app sends the code to `joinPod`. The function checks that the caller is signed in, the code is valid and has not expired,
the pod is not full, and the caller has not tried too many codes. It then adds the member and updates `podIds` in one transaction. Only
after that do the rules let them read the pod. Today the app searches every pod for the code, which is why every account can read them.

**Invites.** A code expires, and changes when a player is removed. A Steward approving each new member is a possible extra.

**The rules** then become simple. A sketch, not the final text:

```text
match /pods/{podId} {
  allow read: if request.auth != null && request.auth.uid in resource.data.memberIds;
  allow create, delete: if false;                       // functions only
  allow update: if isSteward(podId)                     // leader or co-leader
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['name']);
}
```

The tests must show that a stranger, a removed member and a member of another pod are each refused.

Rules alone could check an invite without a server, but it is awkward, and a removed player could keep access to decks.

### 6.3 Why not Azure or Supabase

Both were considered on 2026-12-31 and **ruled out as an unnecessary change**. Firebase is not the weak point: it can serve thousands of
players, and the gaps in 3.2 come from our rules, which would have to be written just as carefully anywhere else.

| Option                                                                     | What it offers                                                                                                                                                                      | Why not                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Supabase** (an independent company; database, accounts and live updates) | Postgres, a standard SQL database that is easier to move elsewhere. [Pro is $25 a month](https://supabase.com/pricing)                                                              | The rewrite and data move above. The free plan pauses a project after a quiet week, so it would mean a fixed monthly fee where Blaze has none                                                                                            |
| **Azure** (Microsoft)                                                      | Also Postgres. Roughly $20 to $35 a month to start, more once live updates outgrow the [20 free connections](https://azure.microsoft.com/pricing/details/web-pubsub/) (an estimate) | The same rewrite, with more separate parts to connect and look after. Hosting includes [100 GB a month, then $0.20 per GB](https://learn.microsoft.com/azure/static-web-apps/quotas). An existing account saves setup, not running costs |

**From scratch the answer could differ.** Pods, players, decks and battles are all linked, which suits SQL, so a new app hoping for
thousands of users might well start on Supabase and Cloudflare. That is not a reason to move an app that works.

**Look again only if** public decks, search across pods or rankings become a real goal, because Firestore is poor at those. Decide that
**before stage 2**, which builds more on Firebase and makes a later move bigger.

## 7. The plan in stages

Sizes are relative: **S** is one session, **M** a few, **L** many. Each stage is useful alone. **Invite outsiders after
stage 3, not before.**

### Stage 0: make what exists safe. Do this whatever else is decided

| Step                                                                                                                                                                                               | Size |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| **Price history:** stop the job if the old history cannot be loaded; refuse to publish fewer files than before; keep a dated copy each week. Then find the slow step or raise the time limit.      | S    |
| **Backups:** switch to Blaze, turn on [daily Firestore backups](https://firebase.google.com/docs/firestore/backups) (kept up to 14 weeks), and **practise one restore**.                           | S    |
| **Pod takeover:** close what rules alone can close now: an ordinary member making themselves leader or asking for a clear, and an outsider writing a member record. The owner publishes the rules. | S    |
| **Names:** stop using an email address as a player's name, and correct any already saved ([3.2](#32-is-it-safe-for-the-app-to-talk-to-the-database-directly)).                                     | S    |
| **Errors:** send the existing anonymised record to a small endpoint, with a daily count that a session can read.                                                                                   | S–M  |
| **Record** the plan, the database region and the backup settings in `console-settings.md`.                                                                                                         | S    |

The price history step changes a workflow file, so a human merges it.

### Stage 1: the new address

Choose the domain, publish to both addresses, try sign-in, deck links, invites and offline use on the new one, then turn the old one
into the "has moved" page. Replaces [ADR 0004](../adr/0004-hosting.md) and reopens [ADR 0008](../adr/0008-no-pr-previews.md) (test
versions). **Size: M.** Early is better: every new player makes it a bigger move.

### Stage 2: a server, and pods it can trust

1. **Foundations (M).** A `functions/` folder with tests on the emulator, a second Firebase project for testing, and a deploy from
   GitHub Actions without a stored key. From then on the rules, functions and Worker all deploy from the repository.
2. **Pod actions (M).** `createPod`, `joinPod`, `newInvite`, `leavePod`, `removeMember`, `setRole`, `deletePod` and `clearChronicles`.
   Only the server writes `podIds`, and invites expire ([6.2](#62-who-may-see-and-change-a-pod)). Finishes BL-3.
3. **Tighten the rules (M).** Members only for pods, and no self-made memberships. Each `test.fails` in `firebase/` becomes a normal
   test. Finishes BL-8.

**The order matters.** Installed apps keep running old code for a while, so: publish the functions, ship an app that uses them,
wait until old versions have gone, and only then tighten the rules. The other way round locks players out. **Straight after tightening,**
check each pod for people who should not be there, correct every `podIds` list once, and change every invite code. Any earlier, and
someone could still add themselves back.

No Firestore path or field is renamed. New ones are only added.

### Stage 3: ready for strangers. Then open the door

| Step                                                                                                                                                                                                      | Size |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| **Fewer reads:** a pod summary updated on each battle, for the pod profile and badges. Chronicles loads recent battles first and older ones on request.                                                   | M    |
| **Account deletion and a privacy page.**                                                                                                                                                                  | M    |
| **Protection from abuse:** [Firebase App Check](https://firebase.google.com/docs/app-check), so only the real app reaches the database; limits on how often an action may run; a way to block an account. | M    |
| **A second look at the rules** with only one question: what can a stranger with an account see or change?                                                                                                 | S    |

### Stage 4: things that happen by themselves. What players would notice

| Step                                                                                                                                                                                                              | Size |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| **Push notices** for invitations, "live now" and battles to rate, switched on by each player. On iPhone they work only when PodMates is [on the home screen](https://firebase.blog/posts/2023/08/fcm-for-safari). | M    |
| **Nightly refresh of linked decks,** slowly and only where the site allows it. The Deck Log and the pod's notice then follow by themselves.                                                                       | M    |

Then shared games on several phones (BL-9) and, if wanted, public decks.

### Stage 5: PriceScry on its own feet. Before it is offered to outsiders

Keep the daily job in GitHub Actions, but publish to file storage with old versions kept, such as
[Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) (free up to 10 GB, and downloads cost nothing). Add a small price
lookup for the Ledger, a real lock if wanted, and price alerts once push exists. **Size: M–L.**

**Charging money** needs care at any stage: Wizards' [Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy) does
not allow a paywall. Get advice before planning on it.

## 8. Risks

- **A server can damage data faster than a phone can.** So backups and the test project come before the first function.
- **More to look after.** Today nothing needs watching overnight. Keep to a handful of functions, and move something only for a
  reason in section 4.
- **It must still work from a phone.** Setting up Blaze, the test project and the deploy permission probably needs a computer once, and so
  does moving the domain.
  After that, sessions push and GitHub deploys, as now.
- **The deck sites may say no.** The Worker introduces itself as a Chrome browser, while the owner's own rule for PriceScry is an
  honest name and no evading of blocks. Use an honest name and ask Archidekt and Moxfield before opening up, and before any nightly job. If one refuses, its
  decks keep the Refresh button.
- **The app and server can disagree on versions.** Old installed apps call new functions, so a function never changes what it
  accepts; it gets a new version beside it.

## 9. Decisions for the owner

| #   | Question                                                                      | Suggested answer                                                                                      |
| --- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | **How open:** friends' pods by invitation, or announced to anyone?            | Friends' pods first. Both need stages 0 to 3                                                          |
| 2   | Which domain name?                                                            | The owner chooses it and buys it at Cloudflare, in their own account. Decide first: it starts stage 1 |
| 3   | May the Firebase project move to Blaze, with a payment card?                  | Yes, with a budget alert. Backups and functions both need it                                          |
| 4   | May GitHub publish the Firestore rules and functions after CI passes?         | Yes, once there is a test project. It replaces "never publish the rules" in `CLAUDE.md` (rule 4)      |
| 5   | Is PriceScry for outsiders, and must it be truly private?                     | Not for outsiders until stage 5. A real lock only if its predictions are worth protecting             |
| 6   | Will you ask Archidekt and Moxfield about more traffic and a nightly refresh? | Yes, before stage 3 ends                                                                              |
| 7   | Stay with Google (Firebase) and Cloudflare?                                   | Yes. Moving to Azure or Supabase is an unnecessary change (6.3)                                       |
| 8   | How long does an invite last, and must a Steward approve who joins?           | A week, and no approval step for friends' pods. Add approval before announcing to anyone              |
| 9   | Should a player choose which pods see a deck?                                 | Not now. Keep "every pod I am in, unless secret", and say so clearly in the app                       |
| 10  | Are public decks, search across pods or rankings a real goal?                 | Probably not. If they are, look at the database again before stage 2 (6.3)                            |

**If you decide only one thing, make it stage 0.** It protects what the group has already recorded.

Once decided: the choices become an ADR, each agreed stage gets a row in the [backlog](../backlog.md), and this file moves to
`docs/history/proposals/` when it is built or declined.

## 10. How this was checked

- **Code:** the main files in `src/services/cloud/`, the Firestore rules and their known gaps, the Worker, the data workflows, and where
  each feature reads and writes.
- **Engine timing:** every sample deck, run in Node on a desktop with the full card database. The middle deck took 28 ms and the
  slowest 47 ms. Loading the cards and combos took about 0.6 s and 45 MB of memory. A phone is slower.
- **PriceScry job:** its last 12 runs, 18 to 29 December 2026. The erasing fault was found by reading the workflow and has not
  happened, as far as the repository shows.
- **Prices and limits:** the providers' own pages, on 2026-12-30. Check them again before paying for anything. The figures added on
  2026-12-31 are looser: the monthly totals for Azure and for 1,000 visits a day, and the price of a .com, are estimates.
- **Pod access:** read from `firebase/firestore.rules` and `src/services/cloud/pods.ts` on 2026-12-31. The design in 6.2 has not been
  built or tested.
- **Not checked:** the Firebase console. The current plan, region, real usage and any backups set up there are unknown, and the read
  counts in 3.4 are worked out, not measured.
