# Civic Optics Protocol

## Automatic source evidence scanner

The home page now scans a government URL or pasted source, extracts topic-matched excerpts and links, detects date and contact mentions, and exports a dated Markdown/JSON evidence report. It is a single-page evidence inventory, not a verified answer service. The original manual assessment is available at workbench.html. Hosted automatic retrieval supports HTTPS .gov and state .us addresses; other domains and blocked pages can be pasted manually. No AI or paid API is needed.

A local-first, evidence-led workbench for inspecting whether public-service information can actually be used by the people who need it. The web interface is in [index.html](index.html). It needs no backend, API key or build step.

## Use

1. Serve this folder with a local HTTP server, or visit the deployed GitHub Pages edition if enabled. From a clone: python -m http.server 8000, then open http://localhost:8000.
2. Paste the text or HTML of a public-service page, import saved .txt or .html, or enter an HTTPS URL. Direct URL access only works if the destination permits browser cross-origin requests.
3. Click Analyze source. The tool records observable signals and provisional suggestions. Plain text cannot tell us how many headings and links a page actually has, so navigability is not automatically scored.
4. Inspect the live page. Check mobile readability, keyboard accessibility, working links, plain-language clarity, completion steps and present official rules. Currency NEVER receives an automatic suggestion.
5. Adjust each score, mark it reviewed, and record sources and recommendations under Findings.
6. Copy the report, download Markdown, or download a JSON audit that can be reopened later.

An index is labeled Draft estimate until all five criteria have been marked reviewed. That still does not make it a legal compliance report, WCAG conformance statement or government endorsement.

## Method

| Criterion | Weight | Inspect |
| --- | ---: | --- |
| Legibility | 20% | Typography, contrast, spacing, paragraph density |
| Understandability | 30% | Plain language and complete, clear instructions |
| Navigability | 20% | Discoverability, orientation, working links |
| Currency | 15% | Current official rules, forms and deadlines |
| Actionability | 15% | Ability to finish the service task |

Index out of 100 = 10 times (0.20L + 0.30U + 0.20N + 0.15C + 0.15A). Each criterion is 0 through 10. Bands: 85+ Excellent, 70–84.9 Strong, 55–69.9 Usable but flawed, below 55 Hard to use.

See [protocol.md](protocol.md) for scoring anchors.

## What cannot be automated

A voting deadline, municipal form, or government procedure may have changed without the page changing. A date printed on a page does not prove its instructions are correct. The tool collects date strings but NEVER turns them into a currency score. Check up-to-date official sources independently.

An approximate English Flesch score does not measure comprehension or accessibility. HTML heading/link counts cannot establish navigability. The software does not test color contrast, keyboard accessibility, legal validity, broken links or actual completion of a task.

## Privacy and exports

The workbench runs in the browser, does not install tracking analytics and does not upload pasted text to an application server. A direct URL fetch contacts the target website through your browser. Source text is held in session memory and is not included in downloaded audits. JSON includes page metadata, scores, review status, observations and analyst notes, so check it before sharing. Import validation rejects malformed scores and review flags.

## Test and develop

The browser app uses standard HTML and ES modules. Run a local HTTP server: module imports may not work from file:// locations.

~~~sh
python -m http.server 8000
node --test tests/*.test.mjs
python -m unittest discover -s tests -p 'test_*.py'
python scorer.py 8 7 8 8 9
python scorer.py 8 7 8 8 9 --json
~~~

CI runs the JavaScript and Python tests on pushes and pull requests.

## Contents

- index.html: accessible, responsive audit workbench.
- app.mjs: source acquisition, review controls, export/import.
- core.mjs: pure measurements, scoring and validation.
- scorer.py: optional standalone weighted-score CLI.
- tests/: repeatable automated checks.
- protocol.md: methods and limitations.
- audits/sample_audit.md: an illustrative audit.

License: CC0 / public domain, consistent with the project's original stated license. Third-party material retains its own rights.
