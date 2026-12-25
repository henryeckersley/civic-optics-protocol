# Product

**Main user:** the person at a city, county or agency who can edit web pages and has a list of complaints but no order to work in. They need to know what to fix first, where, and what to type.

**Second user:** a resident, reporter or advocate who wants evidence that a page is failing people.

**What makes it different:** WAVE and Lighthouse check code. [ScanGov](https://docs.scangov.org/scorecard/) scores government sites on technical standards. Civic Optics also asks whether the page answers a resident's questions, and quotes the answer so a person can judge it.

**Rules**

- Every finding shows its evidence and says how to fix it.
- A blocked page has no score. An unmeasured check is left out, never failed.
- Quote possible answers. Never claim they are correct.
- Never call a score proof of legal compliance.
- Software may change wording only by swapping a word for a plainer one. A person writes the rest, and every change is listed before and after.
- Pages people check stay in their browser, apart from the request to fetch a public address.

## FirstVote, the elections section

**Main user:** someone voting for the first time, on a phone, who knows their state and little else. They should reach the right page or phone number in under a minute.

**Second user:** a school, library or club that wants links to share, and in Georgia a county election office that can change its page. The office needs the shortest list of fixes, text to paste, and evidence it can check.

**FirstVote rules**

- Voter links come first; scores come second.
- Link to official pages. Say which links we could not open.
- In Georgia, every task has a link for every county. If the county's own is missing, dead or old, use the state's.
- Do not score a state until its county pages have been read and hand-checked, as Georgia's were.
- Every finding shows where it came from.
- Never send voters to a site that looks tampered with.
- Unread is not zero.
- A score describes a web page, not the people who run elections.

## Validation design
Predefine task, starting location, endpoint, device, time limit and rules for external links. Gather task-success, navigation steps, elapsed time, errors and user confidence from actual users; record missing observations as unknown. Score the same pages with COP-2, and ask independent reviewers to judge whether each quoted answer really answers the question, blinded to user outcomes. Test whether each dimension and the combined index predict observed outcomes, check inter-rater agreement, and compare against baselines such as readability and existing accessibility tools. Revise or abandon dimensions or weights that do not add value. Publish anonymized data, versioned methods and limitations. Do not claim validated scores before that work.

## Hosting

GitHub Actions publishes `main` to GitHub Pages. The page reader is `api/scan.js` in the FirstVote Index repository, on Vercel. Pasted HTML and the bookmarklet work without it.
