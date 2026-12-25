# Civic Optics

Enter a government web page and find out whether residents can use it. Civic Optics reads the page and the ones around it, looks for answers to the questions people arrive with, and lists what to fix first. Use it at [henryeckersley.github.io/civic-optics-protocol](https://henryeckersley.github.io/civic-optics-protocol/).

Each report has:

- **Eight resident questions**, such as “What does it cost?” and “What if I am turned down?”, each with the sentence that answers it or a note that none was found
- **A fix list in order**, with the evidence, the WCAG criterion where one applies, and code to copy
- **Template problems separated from page problems**, so one fix can clear many pages
- **An editor** with the page's own text marked up. Rewrite a line, or let it make the easy fixes, and the score follows. Copy the page HTML or a change list. Edits stay in your browser, so closing the tab does not lose them
- **A blank service page** built from the eight questions, for writing something new
- **A comparison with up to three other sites**, showing how each one answers the same questions
- **A comparison with your last report**, showing what was fixed and what is new
- **Exports**: PDF, spreadsheet for a ticket system, written report, and JSON

**Voting links:** [FirstVote](firstvote/) is the elections section. Pick any state for its official pages to register, check a registration, find a polling place, vote early or by mail, and see which ID to bring. [Georgia](firstvote/georgia/) goes further, with links and scores for all 159 counties.

Some sites block automated readers. For those, use the bookmarklet, which checks the page from your own browser and also measures text contrast and size. Or save the page and drop the file on the site.

## Command line

Needs [Node.js](https://nodejs.org/) 22 or later.

```sh
npx github:henryeckersley/civic-optics-protocol https://www.usa.gov/passport --pages 10 --links --csv fixes.csv
```

| Option | What it does |
|---|---|
| `--pages N` | Pages to read, starting from the address (default 5, most 100) |
| `--links` | Test the links on each page |
| `--json`, `--csv`, `--md FILE` | Save the full report, a spreadsheet or a written report |
| `--compare FILE` | Show what changed since an earlier `--json` report |
| `--fail-under N` | Exit with status 1 if the score is below N, for use in CI |

To keep a site from slipping, run it weekly in GitHub Actions:

```yaml
on:
  schedule: [{cron: '20 13 * * 1'}]
jobs:
  civic-optics:
    runs-on: ubuntu-latest
    steps:
      - run: npx --yes github:henryeckersley/civic-optics-protocol https://www.example.gov/permits --pages 20 --links --fail-under 75
```

## How it scores

Checks are grouped under legibility (20%), understandability (30%), navigability (20%), currency (15%) and actionability (15%). [protocol.md](protocol.md) lists every check, its weight and its limits. A score is not proof that a page is accurate or meets accessibility law.

## Develop

```sh
npm install
npm start            # http://127.0.0.1:8765
npm test
npm run test:browser
```

| File | What it does |
|---|---|
| `checks.mjs` | Every check and question, as pure functions |
| `site.mjs` | Fix order, template problems, comparison, exports |
| `app.mjs`, `index.html`, `sign.css`, `styles.css` | The website |
| `view.mjs`, `editor.mjs` | The page editor: marks, easy fixes, change list |
| `dom.mjs` | Shared page helpers |
| `capture.mjs` | The bookmarklet |
| `cli.mjs` | The command line |
| `firstvote/` | Voting links for every state, and the map |
| `firstvote/georgia/` | Georgia's county links, scores, data and scoring rules |

The website reads pages through a small service in the [FirstVote-Index repository](https://github.com/henryeckersley/FirstVote-Index), which opens only public `.gov` and state `.us` addresses. Reports stay in your browser. The typeface is Atkinson Hyperlegible Next (SIL Open Font License).
