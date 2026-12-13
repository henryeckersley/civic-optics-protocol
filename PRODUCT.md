# Civic Optics Protocol — product and research charter

COP-1 is an open, provisional measurement standard for public information. Its question is not merely whether information exists, but whether a resident can understand it and complete a defined task. The five original dimensions and weights are retained: legibility (20%), understandability (30%), navigability (20%), currency (15%), actionability (15%).

## Distinction
ScanGov already publishes government digital-experience scorecards (https://docs.scangov.org/scorecard/); WAVE and Lighthouse provide accessibility/technical checks. COP-1's proposed differentiator is a reproducible task-level audit combining language, navigation, correctness against current authoritative sources and practical completion. Its rubric and weights are hypotheses, not a validated scientific scale.

The scanner is an evidence collection aid. It cannot establish that users understand a page or that it actually answers a question. Use it to locate passages and links and flag observable structure. Use the workbench for independent judgments. Compare only audits of the same predefined task and inspection protocol; differences in reviewer and context can invalidate direct comparisons.

## Validation design
Predefine task, starting location, endpoint, device, time limit and rules for external links. Gather task-success, navigation steps, elapsed time, errors and user confidence from actual users; record missing observations as unknown. Ask independent reviewers to score the same pages blinded to user outcomes. Test whether each dimension and the combined index predict observed outcomes, check inter-rater agreement, and compare against baselines such as readability and existing accessibility tools. Revise or abandon dimensions or weights that do not add value. Publish anonymized data, versioned methods and limitations. Do not claim validated scores before that work.

## Product boundaries
- Preserve the original COP-1 scoring and human review.
- Collect evidence automatically wherever possible; distinguish a keyword match from an answer.
- Compare equivalent reviewed audit records and export reproducible reports. Review flags are self-attestations, not third-party verification.
- A blocked page or unknown fact is not a failure score. Never infer legal currency from date strings.
- FirstVote Index is a separate domain-specific research project, not a second general-purpose scanner.

## Hosting
Canonical site: https://henryeckersley.github.io/civic-optics-protocol/. Source: https://github.com/henryeckersley/civic-optics-protocol. The static GitHub Pages interface currently depends on the bounded public-page retrieval API hosted by FirstVote on Vercel; pasted sources work without that service. GitHub Actions builds and deploys the static files.
