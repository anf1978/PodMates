import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  deleteField,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { describe, test } from "vitest";
import { cases, db, pod, remove, seed } from "./setup";

describe("signed-out access", () => {
  test.each(cases)("$path denies all operations", async ({ path, data }) => {
    const ref = doc(db(null), path);
    await assertFails(getDoc(ref));
    await assertFails(updateDoc(ref, { denied: true }));
    await assertFails(deleteDoc(ref));
    await seed(path, data);
    // A new document exercises create rather than update.
    const parent = path.split("/").slice(0, -1).join("/");
    await assertFails(getDocs(collection(db(null), parent)));
    await assertFails(setDoc(doc(db(null), `${parent}/new`), data));
  });
});

describe("user ownership", () => {
  test.each(cases.filter(({ path }) => path.startsWith("users/")))(
    "$path owner CRUD; outsiders cannot read or write",
    async ({ path, data }) => {
      const owner = doc(db("alice"), path);
      await assertSucceeds(getDoc(owner));
      await assertSucceeds(updateDoc(owner, { updated: true }));
      await assertSucceeds(deleteDoc(owner));
      await assertSucceeds(setDoc(owner, data));
      const outsider = doc(db("mallory"), path);
      await assertFails(getDoc(outsider));
      await assertFails(updateDoc(outsider, { updated: true }));
      await assertFails(deleteDoc(outsider));
      await assertSucceeds(deleteDoc(owner));
      await assertFails(setDoc(outsider, data));
    },
  );

  test("owners can list each own subcollection, but not another user's private data", async () => {
    for (const name of ["decks", "linkedDecks", "trades", "spoilerVotes"]) {
      await assertSucceeds(getDocs(collection(db("alice"), `users/alice/${name}`)));
    }
    for (const name of ["linkedDecks", "trades"]) {
      await assertFails(
        getDoc(doc(db("bob"), `users/alice/${name}/${name === "trades" ? "trade" : "link"}`)),
      );
      await assertFails(getDocs(collection(db("bob"), `users/alice/${name}`)));
    }
    await assertFails(getDoc(doc(db("bob"), "users/alice")));
  });

  test("podmates read votes and non-secret mirrored decks, never write them", async () => {
    for (const path of ["users/alice/spoilerVotes/card", "users/alice/decks/deck"]) {
      const ref = doc(db("bob"), path);
      await assertSucceeds(getDoc(ref));
      await assertFails(updateDoc(ref, { updated: true }));
      await assertFails(deleteDoc(ref));
    }
    await assertSucceeds(getDocs(collection(db("bob"), "users/alice/spoilerVotes")));
    await assertSucceeds(
      getDocs(query(collection(db("bob"), "users/alice/decks"), where("secret", "==", false))),
    );
    await assertFails(getDocs(collection(db("bob"), "users/alice/decks")));
    await assertFails(getDoc(doc(db("bob"), "users/alice/decks/secret")));
    await assertSucceeds(getDoc(doc(db("alice"), "users/alice/decks/secret")));
  });

  test("missing or disjoint podIds do not grant sharing", async () => {
    for (const podIds of [[], ["other"]]) {
      await seed("users/bob", { podIds });
      await assertFails(getDoc(doc(db("bob"), "users/alice/decks/deck")));
      await assertFails(getDoc(doc(db("bob"), "users/alice/spoilerVotes/card")));
    }
    await seed("users/bob", {});
    await assertFails(getDoc(doc(db("bob"), "users/alice/decks/deck")));
  });
});

describe("pods and members", () => {
  test("pod creation needs its own leader; only leader deletes", async () => {
    await assertSucceeds(setDoc(doc(db("alice"), "pods/new"), pod));
    await assertFails(setDoc(doc(db("mallory"), "pods/forged"), pod));
    for (const uid of ["bob", "carol", "mallory"]) {
      await assertFails(deleteDoc(doc(db(uid), "pods/pod")));
    }
    await assertSucceeds(deleteDoc(doc(db("alice"), "pods/pod")));
  });

  test.each(["alice", "bob", "carol"])(
    "%s updates pod as leader, co-leader or member",
    async (uid) => {
      await assertSucceeds(updateDoc(doc(db(uid), "pods/pod"), { name: "Updated" }));
      await assertSucceeds(getDoc(doc(db(uid), "pods/pod")));
    },
  );

  test("outsider cannot update without adding themselves", async () => {
    await assertFails(updateDoc(doc(db("mallory"), "pods/pod"), { name: "Denied" }));
  });

  test("existing member can remove themselves using the current-member branch", async () => {
    await assertSucceeds(
      updateDoc(doc(db("carol"), "pods/pod"), {
        memberIds: pod.memberIds.filter((uid) => uid !== "carol"),
      }),
    );
  });

  test.each(["alice", "bob", "carol"])(
    "%s manages member via leader, co-leader or self",
    async (uid) => {
      const ref = doc(db(uid), "pods/pod/members/carol");
      await assertSucceeds(setDoc(ref, { displayName: "Carol" }));
      await assertSucceeds(updateDoc(ref, { displayName: "C" }));
      await assertSucceeds(getDoc(ref));
      await assertSucceeds(deleteDoc(ref));
      await assertSucceeds(setDoc(ref, { displayName: "Carol" }));
    },
  );

  test.each(["alice", "bob"])(
    "%s, a Steward, can open and close a Clear Chronicles request (091)",
    async (uid) => {
      const ref = doc(db(uid), "pods/pod");
      await assertSucceeds(
        updateDoc(ref, { chronicleClearRequest: { byUid: uid, byName: uid, at: 1 } }),
      );
      await assertSucceeds(updateDoc(ref, { chronicleClearRequest: deleteField() }));
    },
  );

  test("Stewards give and take back badges on a member's record; other members cannot (147)", async () => {
    const award = (uid: string) => ({
      awards: { comeback: { at: 1, by: uid, byName: uid, note: "Nice" } },
    });
    const carol = "pods/pod/members/carol";
    await assertSucceeds(
      setDoc(
        doc(db("carol"), carol),
        { displayName: "Carol", badges: { mise: { at: 1, found: 1 } } },
        { merge: true },
      ),
    );
    for (const uid of ["alice", "bob"]) {
      await assertSucceeds(setDoc(doc(db(uid), carol), award(uid), { merge: true }));
      await assertSucceeds(
        setDoc(doc(db(uid), carol), { awards: { comeback: deleteField() } }, { merge: true }),
      );
    }
    await assertFails(
      setDoc(doc(db("carol"), "pods/pod/members/alice"), award("carol"), { merge: true }),
    );
  });

  test("ordinary members and outsiders cannot manage someone else's member record", async () => {
    for (const uid of ["carol", "mallory"]) {
      const ref = doc(db(uid), "pods/pod/members/alice");
      await assertFails(updateDoc(ref, { displayName: "Denied" }));
      await assertFails(deleteDoc(ref));
      await assertFails(setDoc(doc(db(uid), "pods/pod/members/dave"), { displayName: "Denied" }));
    }
  });
});

describe("member-gated collections", () => {
  const paths = cases.filter(
    ({ path }) => path.startsWith("pods/pod/") && !path.includes("/members/"),
  );
  test.each(paths)(
    "$path members read/list; outsiders cannot read or create",
    async ({ path, data }) => {
      await assertSucceeds(getDoc(doc(db("carol"), path)));
      const parent = path.split("/").slice(0, -1).join("/");
      await assertSucceeds(getDocs(collection(db("carol"), parent)));
      await assertFails(getDoc(doc(db("mallory"), path)));
      await assertFails(getDocs(collection(db("mallory"), parent)));
      await assertFails(setDoc(doc(db("mallory"), `${parent}/new`), data));
      await assertFails(updateDoc(doc(db("mallory"), path), { updated: true }));
      await assertFails(deleteDoc(doc(db("mallory"), path)));
    },
  );

  test.each(["tableFormations", "gatherings"])("%s allows member CRUD", async (name) => {
    const ref = doc(db("carol"), `pods/pod/${name}/new`);
    await assertSucceeds(setDoc(ref, { name: "Table", title: "Night" }));
    await assertSucceeds(updateDoc(ref, { updated: true }));
    await assertSucceeds(deleteDoc(ref));
  });
});

describe("chronicle management", () => {
  test("any member creates; a nonparticipant cannot edit or delete", async () => {
    await assertSucceeds(
      setDoc(doc(db("dave"), "pods/pod/chronicles/new"), { participants: ["carol"] }),
    );
    await assertFails(updateDoc(doc(db("dave"), "pods/pod/chronicles/game"), { notes: "Denied" }));
    await assertFails(deleteDoc(doc(db("dave"), "pods/pod/chronicles/game")));
  });

  test.each(["alice", "bob", "carol"])(
    "%s manages as leader, co-leader or participant",
    async (uid) => {
      const ref = doc(db(uid), "pods/pod/chronicles/game");
      await assertSucceeds(updateDoc(ref, { notes: "Updated" }));
      await assertSucceeds(deleteDoc(ref));
    },
  );

  test.each([{}, { participants: [] }])(
    "any member manages legacy/empty participants %j",
    async (data) => {
      await seed("pods/pod/chronicles/game", data);
      const ref = doc(db("dave"), "pods/pod/chronicles/game");
      await assertSucceeds(updateDoc(ref, { notes: "Updated" }));
      await assertSucceeds(deleteDoc(ref));
    },
  );

  test("the players and Stewards record who won; other members cannot", async () => {
    const game = "pods/pod/chronicles/game";
    await assertFails(updateDoc(doc(db("dave"), game), { winnerDeck: 0 }));
    for (const uid of ["alice", "bob", "carol"])
      await assertSucceeds(updateDoc(doc(db(uid), game), { winnerDeck: 1 }));
    await assertSucceeds(updateDoc(doc(db("carol"), game), { winnerDeck: null }));
  });

  test("participant or leader no longer in memberIds cannot manage", async () => {
    await seed("pods/pod", { ...pod, memberIds: ["dave"] });
    for (const uid of ["alice", "bob", "carol"]) {
      await assertFails(updateDoc(doc(db(uid), "pods/pod/chronicles/game"), { notes: "Denied" }));
      await assertFails(deleteDoc(doc(db(uid), "pods/pod/chronicles/game")));
    }
  });
});

describe("impact settings", () => {
  test.each(["alice", "bob"])("%s writes impactCards but not arbitrary settings", async (uid) => {
    const ref = doc(db(uid), "pods/pod/settings/impactCards");
    await assertSucceeds(updateDoc(ref, { changes: { card: true } }));
    await assertSucceeds(setDoc(ref, {}));
    await assertFails(setDoc(doc(db(uid), "pods/pod/settings/other"), { changes: {} }));
  });

  test("only leader deletes settings; members cannot create or update", async () => {
    for (const uid of ["bob", "carol"]) {
      await assertFails(deleteDoc(doc(db(uid), "pods/pod/settings/impactCards")));
    }
    await assertFails(setDoc(doc(db("carol"), "pods/pod/settings/impactCards"), { changes: {} }));
    await assertFails(
      updateDoc(doc(db("carol"), "pods/pod/settings/impactCards"), { changes: {} }),
    );
    await assertSucceeds(deleteDoc(doc(db("alice"), "pods/pod/settings/impactCards")));
    await assertSucceeds(
      setDoc(doc(db("alice"), "pods/pod/settings/impactCards"), { changes: {} }),
    );
    await seed("pods/pod/settings/other", {});
    await assertSucceeds(deleteDoc(doc(db("alice"), "pods/pod/settings/other")));
  });
});

describe("nominations and activity", () => {
  test("nomination needs a member author, string card and unchanged author on update", async () => {
    const ref = doc(db("carol"), "pods/pod/impactNominations/new");
    await assertFails(setDoc(ref, { by: "dave", card: "Sol Ring" }));
    await assertFails(setDoc(ref, { by: "carol" }));
    await assertFails(setDoc(ref, { by: "carol", card: 42 }));
    await assertSucceeds(setDoc(ref, { by: "carol", card: "Sol Ring" }));
    await assertSucceeds(updateDoc(ref, { note: "Updated" }));
    await assertFails(updateDoc(ref, { by: "dave" }));
    await assertFails(
      updateDoc(doc(db("dave"), "pods/pod/impactNominations/new"), { note: "Denied" }),
    );
  });

  test.each(["impactNominations/card", "activity/event"])(
    "%s author/leader/co-leader deletes",
    async (suffix) => {
      const path = `pods/pod/${suffix}`;
      const data = suffix.startsWith("activity")
        ? { by: "carol", type: "deck" }
        : { by: "carol", card: "Sol Ring" };
      for (const uid of ["carol", "alice", "bob"]) {
        await seed(path, data);
        await assertSucceeds(deleteDoc(doc(db(uid), path)));
      }
      await seed(path, data);
      await assertFails(deleteDoc(doc(db("dave"), path)));
    },
  );

  test.each(["deck", "gathering", "live", "nomination", "joined", "invite", "rsvp", "cancelled"])(
    "activity accepts %s, never updates",
    async (type) => {
      const ref = doc(db("carol"), "pods/pod/activity/new");
      await assertSucceeds(setDoc(ref, { by: "carol", type }));
      for (const uid of ["alice", "bob", "carol"]) {
        await assertFails(updateDoc(doc(db(uid), ref.path), { subject: "Denied" }));
      }
    },
  );

  test("activity rejects forged author and unsupported or missing type", async () => {
    const ref = doc(db("carol"), "pods/pod/activity/new");
    for (const data of [
      { by: "dave", type: "deck" },
      { by: "carol", type: "other" },
      { by: "carol" },
    ]) {
      await assertFails(setDoc(ref, data));
    }
  });
});

describe("default deny", () => {
  test.each([
    "other/doc",
    "users/alice/unknown/doc",
    "pods/pod/unknown/doc",
    "users/alice/decks/deck/nested/doc",
  ])("%s has no implicit recursive access", async (path) => {
    await seed(path, {});
    const ref = doc(db("alice"), path);
    await assertFails(getDoc(ref));
    await assertFails(setDoc(ref, {}));
    await assertFails(deleteDoc(ref));
  });
});

describe("SECURITY: unchanged-rule gaps requiring human decisions", () => {
  // SECURITY: pod and member reads check only authentication, not membership.
  test.fails.each(["pods/pod", "pods/pod/members/alice"])(
    "outsider cannot read %s",
    async (path) => {
      await assertFails(getDoc(doc(db("mallory"), path)));
    },
  );

  // SECURITY: self-asserted user podIds suffice to read another user's non-secret decks/votes.
  test.fails.each(["users/alice/decks/deck", "users/alice/spoilerVotes/card"])(
    "forged shared podIds cannot expose %s",
    async (path) => {
      await assertSucceeds(updateDoc(doc(db("mallory"), "users/mallory"), { podIds: ["pod"] }));
      await assertFails(getDoc(doc(db("mallory"), path)));
    },
  );

  // SECURITY: an outsider can add themselves through request.resource.data.memberIds.
  test.fails("outsider cannot self-join by rewriting the pod", async () => {
    await assertFails(
      updateDoc(doc(db("mallory"), "pods/pod"), { memberIds: [...pod.memberIds, "mallory"] }),
    );
  });

  // SECURITY: members can rewrite authority fields, not just ordinary pod metadata.
  test.fails("ordinary member cannot take leadership", async () => {
    await assertFails(
      updateDoc(doc(db("carol"), "pods/pod"), { leaderId: "carol", coLeaderIds: [] }),
    );
  });

  // SECURITY: the two-Steward Clear Chronicles gate (091) is app-side; any member can write the request.
  test.fails("ordinary member cannot open a Clear Chronicles request", async () => {
    await assertFails(
      updateDoc(doc(db("carol"), "pods/pod"), {
        chronicleClearRequest: { byUid: "carol", byName: "Carol", at: 1 },
      }),
    );
  });

  // SECURITY: member record self-writes do not require pod membership.
  test.fails("outsider cannot create their own member record", async () => {
    await assertFails(
      setDoc(doc(db("mallory"), "pods/pod/members/mallory"), { displayName: "Outsider" }),
    );
  });

  // SECURITY: nomination update checks author ownership but not current membership.
  test.fails("removed nomination author cannot update", async () => {
    await seed("pods/pod/impactNominations/card", { by: "eve", card: "Sol Ring" });
    await assertFails(
      updateDoc(doc(db("eve"), "pods/pod/impactNominations/card"), { note: "Changed" }),
    );
  });

  // SECURITY: request.auth != null also includes Firebase anonymous accounts.
  test.fails.each(cases)(
    "anonymous account cannot write account-only $path",
    async ({ path, data }) => {
      const authorData =
        path.includes("/impactNominations/") || path.includes("/activity/")
          ? { ...data, by: "alice" }
          : data;
      await remove(path);
      await assertFails(setDoc(doc(db("alice", true), path), authorData));
    },
  );
});

describe("deck log", () => {
  const view = (n: number, extra: object = {}) => ({
    podViewCount: n,
    lastChartedAt: 1700000000000,
    lastChartedBy: "Bob",
    ...extra,
  });

  test("a podmate may add exactly one view to a shared deck, and nothing else", async () => {
    const ref = doc(db("bob"), "users/alice/decks/deck");
    await assertSucceeds(updateDoc(ref, view(1)));
    await assertFails(updateDoc(ref, view(1))); // must be the current count + 1
    await assertFails(updateDoc(ref, view(5)));
    await assertSucceeds(updateDoc(ref, view(2)));
    await assertFails(updateDoc(ref, view(3, { wins: 9 })));
    await assertFails(updateDoc(ref, view(3, { list: "1 Island" })));
    await assertFails(updateDoc(ref, view(3, { lastChartedBy: "x".repeat(81) })));
    await assertFails(updateDoc(ref, view(3, { lastChartedAt: "today" })));
    await assertFails(updateDoc(ref, { chartCount: 1 }));
  });

  test("no views on secret decks or from outside the pod", async () => {
    await assertFails(updateDoc(doc(db("bob"), "users/alice/decks/secret"), view(1)));
    await assertFails(updateDoc(doc(db("mallory"), "users/alice/decks/deck"), view(1)));
  });

  test("the owner keeps every counter and the change log", async () => {
    const ref = doc(db("alice"), "users/alice/decks/deck");
    await assertSucceeds(
      updateDoc(ref, { chartCount: 3, wins: 1, lastChartedAt: 1, lastChartedBy: "Alice" }),
    );
    await assertFails(updateDoc(ref, { lastChartedBy: "x".repeat(81) }));
    const change = doc(db("alice"), "users/alice/decks/deck/changes/c1");
    const entry = { at: 1, added: ["1 Sol Ring"], removed: [], sparkBefore: 5, sparkAfter: 5.2 };
    await assertSucceeds(setDoc(change, entry));
    await assertSucceeds(updateDoc(change, { note: "faster mana" }));
    await assertFails(updateDoc(change, { note: "x".repeat(281) }));
    await assertFails(setDoc(change, { ...entry, added: Array(301).fill("1 Island") }));
    await assertSucceeds(deleteDoc(change));
  });

  test("podmates read a shared deck's change log but never write it", async () => {
    await seed("users/alice/decks/deck/changes/c1", { at: 1, added: [], removed: [] });
    await seed("users/alice/decks/secret/changes/c1", { at: 1, added: [], removed: [] });
    await assertSucceeds(getDoc(doc(db("bob"), "users/alice/decks/deck/changes/c1")));
    await assertSucceeds(getDocs(collection(db("bob"), "users/alice/decks/deck/changes")));
    await assertFails(setDoc(doc(db("bob"), "users/alice/decks/deck/changes/c2"), { at: 2 }));
    await assertFails(
      updateDoc(doc(db("bob"), "users/alice/decks/deck/changes/c1"), { note: "x" }),
    );
    await assertFails(deleteDoc(doc(db("bob"), "users/alice/decks/deck/changes/c1")));
    await assertFails(getDoc(doc(db("bob"), "users/alice/decks/secret/changes/c1")));
    await assertFails(getDoc(doc(db("mallory"), "users/alice/decks/deck/changes/c1")));
    await assertSucceeds(getDoc(doc(db("alice"), "users/alice/decks/secret/changes/c1")));
  });
});

describe("deck notes and Spark checks", () => {
  const notes = {
    primer: "Go wide, then win.",
    cards: { "Sol Ring": { roles: ["ramp"], text: "Fast mana", at: 1 } },
    shareForTuning: true,
    updatedAt: 1,
  };
  const check = { verdict: "right", spark: 6.4, at: 1, podId: "pod" };

  test("the owner writes notes and Spark checks; podmates only read them", async () => {
    const mine = doc(db("alice"), "users/alice/decks/deck/notes/current");
    await assertSucceeds(setDoc(mine, notes));
    await assertSucceeds(updateDoc(mine, { primer: "Updated" }));
    await assertFails(setDoc(doc(db("alice"), "users/alice/decks/deck/notes/other"), notes));
    await assertFails(updateDoc(mine, { shareForTuning: "yes" }));
    await assertSucceeds(getDoc(doc(db("bob"), "users/alice/decks/deck/notes/current")));
    await assertFails(setDoc(doc(db("bob"), "users/alice/decks/deck/notes/current"), notes));
    await assertFails(deleteDoc(doc(db("bob"), "users/alice/decks/deck/notes/current")));
    await assertFails(getDoc(doc(db("mallory"), "users/alice/decks/deck/notes/current")));

    const answer = doc(db("alice"), "users/alice/decks/deck/sparkChecks/game");
    await assertSucceeds(setDoc(answer, check));
    await assertFails(setDoc(answer, { ...check, verdict: "amazing" }));
    await assertFails(setDoc(answer, { spark: 6 }));
    await assertSucceeds(getDocs(collection(db("bob"), "users/alice/decks/deck/sparkChecks")));
    await assertFails(setDoc(doc(db("bob"), "users/alice/decks/deck/sparkChecks/game"), check));
    await assertSucceeds(deleteDoc(answer));
    await assertSucceeds(deleteDoc(mine));
  });

  test("a secret deck's notes and Spark checks stay with its owner", async () => {
    await seed("users/alice/decks/secret/notes/current", notes);
    await seed("users/alice/decks/secret/sparkChecks/game", check);
    await assertFails(getDoc(doc(db("bob"), "users/alice/decks/secret/notes/current")));
    await assertFails(getDoc(doc(db("bob"), "users/alice/decks/secret/sparkChecks/game")));
    await assertSucceeds(getDoc(doc(db("alice"), "users/alice/decks/secret/notes/current")));
  });
});
