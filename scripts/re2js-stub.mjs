// Stands in for `re2js` in the build (vite.config.js `resolve.alias`, 103). Firestore imports re2js only to
// evaluate regex and LIKE filters in its Pipelines queries, which PodMates never runs; the real library is
// about 61 KB of gzip code. Firestore wraps each use in try/catch, so a call would log a warning and return
// an error value instead of breaking the page.
export class RE2JS {
  static compile() {
    throw new Error("re2js is not bundled: PodMates does not run Firestore Pipelines queries");
  }
}
