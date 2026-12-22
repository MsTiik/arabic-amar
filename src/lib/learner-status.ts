/**
 * Tells first-time visitors from returning learners before React starts.
 *
 * Pages are static, so the server can't know who is visiting. This inline
 * script marks <html> before first paint and globals.css shows the matching
 * version of the homepage, so neither group sees the other's flash past.
 *
 * Self-contained: it repeats the progress storage key and the rule in
 * `isReturningLearner` (whats-new.ts). tests/lib/learner-status.test.ts keeps
 * them in step.
 */
export const learnerBootstrapScript = `
(function() {
  try {
    var p = JSON.parse(localStorage.getItem("arabic-amar:progress:v1") || "null");
    var returning = !!p && (Object.keys(p.words || {}).length > 0 || !!(p.streak && p.streak.lastDay));
    document.documentElement.dataset.learner = returning ? "returning" : "new";
  } catch (_) {}
})();
`.trim();
