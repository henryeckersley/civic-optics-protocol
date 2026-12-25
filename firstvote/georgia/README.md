# FirstVote Georgia

The Georgia part of [FirstVote](../), in [Civic Optics](../../README.md): voting links for all 159 counties, and a score for how well each county's election page guides a first-time voter. See it at [henryeckersley.github.io/civic-optics-protocol/firstvote/georgia](https://henryeckersley.github.io/civic-optics-protocol/firstvote/georgia/).

- **Voters** pick a county and get 12 links: register, find a polling place, vote early, see which ID to bring, call the office and so on. When the county has no working page for a task, the link goes to the state.
- **Election offices** get a list of what is missing, HTML to paste into the page, dead links, and a comparison with counties of similar size. `?county=clayton` opens one county.
- **Reporters and researchers** get statewide totals and every finding with its evidence, as CSV or JSON.

## The score

The reader opens the county's election page and up to 10 pages it links to, looks for 12 tasks in four groups, and tests each link it relies on.

| Finding | Points | Meaning |
|---|---|---|
| Clear | 1 | Named in a link or heading on the election page, or answered in its text |
| Hard to spot | ½ | One click further in, or behind a link that does not name the task |
| Out of date | ½ | The label names a past election year |
| Dead link | 0 | The only link to it returned an error |
| Not found | 0 | Not found on any page read |

The score is the average, out of 100. A county with several election pages is scored on its best one. A county that cannot be read is left unscored, never given a zero.

The December 24, 2026 data scores 132 counties, home to 94% of Georgians. In 205 findings drawn at random, 198 matched their evidence. The project checked those itself; nobody else has repeated it. The reader cannot see text inside images or PDFs, and the score says nothing about accuracy, legal compliance or how a county runs elections.

This score counts voting tasks. The Civic Optics score measures whether a page can be read, understood and used. Each county report links to that check, and a Civic Optics report on a county website links back here.

## Refresh the data

Run these from the repository root:

```sh
cp firstvote/georgia/index-data.json /tmp/previous.json
npm run collect
node firstvote/georgia/scripts/check-data.mjs firstvote/georgia/index-data.json /tmp/previous.json
```

`refresh.yml` does this on the 5th of each month and pushes the result to `data-refresh` for review. It never changes `main`.

| File | What it does |
|---|---|
| `data/seeds.json` | Each county's election page address. Fix a wrong page here. |
| `evaluate.mjs` | The 12 tasks and the scoring rules |
| `scripts/collect.mjs` | Reads the pages, one request at a time per site |
| `index-data.json` | The published findings |
| `index-core.mjs`, `index-ui.mjs`, `../styles.css` | The page |

Population figures are Census Bureau estimates for July 1, 2025. Not a government website.
