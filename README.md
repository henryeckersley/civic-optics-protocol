# Civic Optics Protocol (COP-1)

A single public tool for evaluating how usable government information is. Open https://henryeckersley.github.io/civic-optics-protocol/, enter a government page or paste content, inspect an estimated score and five criteria, review each criterion and export a report. No account or payment.

## Scoring
Original COP-1 weights: legibility 20%, understandability 30%, navigability 20%, currency 15%, actionability 15%. Automated suggestions are 10 times the fraction of passed observable checks (rounded), with at least two applicable checks per criterion. Unknown checks are excluded; the per-check evidence is included in exports. They use source-level signals; they are provisional, not measurements of actual user outcomes. Currency and unsupported dimensions remain unknown. The displayed interval incorporates the possible points of unrated dimensions. Reviewers can correct ratings and mark each reviewed. All five reviewed ratings produce a self-attested score out of 100. The proposed standard is not empirically validated. The exported report includes evidence, source date, hash, findings and notes.

## Architecture
index.html, audit-ui.css and audit-ui.mjs are the one interface. unified-core.mjs, core.mjs and audit-engine.mjs implement the existing scoring method and deterministic evidence checks. The public page retrieval service is hosted by FirstVote at /api/scan; .gov/state .us only, bounded retrieval; blocked pages can be pasted. Old public paths redirect to the main application. Run python -m http.server 8765 for a local preview. Unit and Chromium tests verify scoring, state, download and mobile behavior. No external paid API is used.
