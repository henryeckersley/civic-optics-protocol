# Civic Optics Protocol (COP-1) — scoring standard

A page can be readable without being correct, and current without being usable. COP-1 evaluates five distinct properties of public-facing civic information. Each is a human judgment on a 0–10 scale.

| Criterion | Weight | Question |
| --- | ---: | --- |
| **Legibility** | 20% | Can people read the page comfortably, including on mobile and with assistive settings? |
| **Understandability** | 30% | Can a non-expert understand eligibility, conditions and instructions? |
| **Navigability** | 20% | Can a visitor find the relevant information or service? |
| **Currency** | 15% | Does the page match the rules, deadlines, forms and official guidance in effect now? |
| **Actionability** | 15% | Can a visitor complete the task or confidently determine the next step? |

The anchors are 9–10 exemplary, 7–8 mostly successful, 5–6 usable but flawed, 3–4 significant barriers, and 0–2 severe failure. Intermediate values are appropriate if justified.

## Index

~~~text
COP-1 / 100 = 10 × (0.20 × L + 0.30 × U + 0.20 × N + 0.15 × C + 0.15 × A)
~~~

All five scores must be finite and within 0–10. Bands: 85+ Excellent; 70–84.9 Strong; 55–69.9 Usable but flawed; below 55 Hard to use. An index cannot be described as a reviewed audit until every criterion is independently evaluated. The browser distinguishes draft suggestions from reviewed scores.

## Automated evidence and its limits

The workbench counts words, approximate reading ease, specified bureaucratic and action terms, date strings, and when HTML is supplied, headings, links, list items and forms. These are cues to investigate, not conclusions about real users. Plain text loses structure and therefore has no navigability estimate. Dates and update wording DO NOT establish freshness or legal validity. The software intentionally has no automatic currency estimate.

## Manual inspections

- **Legibility:** test at mobile sizes and increased zoom, contrast, spacing and link legibility. Reading ease is not an accessibility test.
- **Understandability:** check whether a first-time visitor can identify eligibility, requirements, steps and exceptions without knowing government jargon.
- **Navigability:** check the entry path, actual link destinations, meaningful labels, keyboard use and dead ends.
- **Currency:** corroborate the page with authoritative, currently applicable regulations, deadlines, office instructions and forms. Record exact sources and check dates.
- **Actionability:** attempt the actual user path without submitting a real form unless authorized. Check required documents, contacts and final outcome.

## Reproducibility

An audit should record the page URL, inspection date, intended user task, numeric ratings, which criteria were reviewed, key observed problems, current sources independently checked, and a prioritized fix. The findings are more useful than a small difference in composite index. Avoid comparing audits of different tasks or inspection standards as equivalent.

A COP-1 audit does not certify accessibility, legal compliance or government approval.
