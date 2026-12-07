// Report on the Commander Spellbook combos that the snapshot leaves out because they need a "fill-in"
// piece (a template such as "a zero-cost spell" instead of a named card), and on the free-text setup
// notes (prerequisites) of the combos it keeps. Used by spellbook-snapshot.mjs; changes no output
// of the snapshot itself. The report decides which templates PodMates can learn to check.
import { setupNeeds } from "./setup-needs.mjs";
import { WARP_RE, WIN_RE } from "./spellbook-compact.mjs";

/**
 * @typedef {{ name: string, query: string, combos: number, winOrWarp: number, popularity: number,
 *   examples: string[] }} TemplateStat
 * @typedef {{ templates: Map<string, TemplateStat>, withTemplates: number, templatesWinOrWarp: number,
 *   allNamedOk: number, withNotes: number, notes: { pop: number, cards: string[], text: string }[],
 *   shape: string, needs: Map<string, { combos: number, popularity: number, examples: string[] }> }} TemplateReport
 */

/** @returns {TemplateReport} */
export function emptyReport() {
  return {
    templates: new Map(),
    withTemplates: 0,
    templatesWinOrWarp: 0,
    allNamedOk: 0,
    withNotes: 0,
    notes: [],
    shape: "",
    needs: new Map(),
  };
}

/** @param {any} p */
const featureName = (p) =>
  (p && p.feature && p.feature.name) || (p && p.name) || (typeof p === "string" ? p : "");

/**
 * Adds one status-OK, Commander-legal variant to the report.
 * @param {TemplateReport} report
 * @param {any} v a variant from the Spellbook export
 */
export function addVariant(report, v) {
  const produces = (v.produces || []).map(featureName).filter(Boolean);
  const winOrWarp = produces.some((/** @type {string} */ f) => WIN_RE.test(f) || WARP_RE.test(f));
  const cards = (v.uses || []).map((/** @type {any} */ u) => u.card && u.card.name).filter(Boolean);
  const pop = Number(v.popularity) || 0;
  const requires = v.requires || [];
  if (winOrWarp)
    for (const need of setupNeeds(v)) {
      let stat = report.needs.get(need);
      if (!stat) report.needs.set(need, (stat = { combos: 0, popularity: 0, examples: [] }));
      stat.combos++;
      stat.popularity += pop;
      if (stat.examples.length < 3) stat.examples.push(cards.join(" + "));
    }
  if (requires.length) {
    report.withTemplates++;
    if (winOrWarp) report.templatesWinOrWarp++;
    if (!report.shape)
      report.shape = JSON.stringify(requires[0])
        .replace(/https?:[^"]+/g, "URL")
        .slice(0, 600);
    for (const req of requires) {
      const t = req.template || req;
      const key = String(t.id ?? t.name);
      let stat = report.templates.get(key);
      if (!stat) {
        stat = {
          name: String(t.name || "?"),
          query: String(t.scryfallQuery ?? t.scryfall_query ?? ""),
          combos: 0,
          winOrWarp: 0,
          popularity: 0,
          examples: [],
        };
        report.templates.set(key, stat);
      }
      stat.combos++;
      if (winOrWarp) stat.winOrWarp++;
      stat.popularity += pop;
      if (winOrWarp && stat.examples.length < 3)
        stat.examples.push(`${cards.join(" + ")} -> ${produces[0] || "?"}`);
    }
    return;
  }
  if (!winOrWarp) return;
  report.allNamedOk++;
  const text = String(v.notablePrerequisites || "").trim();
  if (text) {
    report.withNotes++;
    report.notes.push({ pop, cards, text: text.replace(/\s+/g, " ").slice(0, 300) });
  }
}

/**
 * The report as text: templates by the win-or-warp combos that need them, then the most popular
 * named-card combos that carry a setup note.
 * @param {TemplateReport} report
 * @param {number} [top]
 */
export function formatReport(report, top = 150) {
  const lines = [
    `win-or-warp combos with all cards named: ${report.allNamedOk}; of those with a notable setup note: ${report.withNotes}`,
    `combos with fill-in pieces (templates): ${report.withTemplates}; win or warp: ${report.templatesWinOrWarp}; distinct templates: ${report.templates.size}`,
    `templates with a Scryfall query: ${[...report.templates.values()].filter((t) => t.query).length}`,
    `first requirement's shape: ${report.shape}`,
    `--- templates by win-or-warp combos (top ${top}): winOrWarp, combos, popularity, name, query, examples ---`,
  ];
  [...report.templates.values()]
    .sort((a, b) => b.winOrWarp - a.winOrWarp || b.popularity - a.popularity)
    .slice(0, top)
    .forEach((t) =>
      lines.push(
        `${t.winOrWarp}\t${t.combos}\t${t.popularity}\t${t.name}\t${t.query || "(no query)"}\t${t.examples.join(" | ")}`,
      ),
    );
  lines.push(
    `--- setup needs ("You have a way to ...") of win-or-warp combos (top ${top}): combos, popularity, need, examples ---`,
  );
  [...report.needs.entries()]
    .sort((a, b) => b[1].combos - a[1].combos || b[1].popularity - a[1].popularity)
    .slice(0, top)
    .forEach(([need, n]) =>
      lines.push(`${n.combos}\t${n.popularity}\t${need}\t${n.examples.join(" | ")}`),
    );
  lines.push(`--- most popular win-or-warp named combos with a setup note (top ${top}) ---`);
  report.notes
    .sort((a, b) => b.pop - a.pop)
    .slice(0, top)
    .forEach((n) => lines.push(`${n.pop}\t${n.cards.join(" + ")}\t${n.text}`));
  return lines.join("\n") + "\n";
}
