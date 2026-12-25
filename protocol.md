# Civic Optics Protocol, version 2 (COP-2)

COP-2 scores how well a government web page works for a resident. It keeps COP-1's five criteria and weights. What changed: COP-1 asked a person for five ratings from 0 to 10, and two people could disagree with no way to settle it. COP-2 replaces the ratings with named checks. The same page on the same day gets the same score. COP-1 is kept in [`archive/cop-1`](archive/cop-1/protocol.md).

## Scoring

1. Each check passes (1), partly passes (½) or fails (0). A check that does not apply, or could not be measured, is left out.
2. Checks weigh 3 if the problem stops people, 2 if it slows them down and 1 if it is polish. These appear as “Fix first,” “Fix soon” and “Polish.” A problem that only partly fails on every page it touches drops one level.
3. A criterion's score is the weighted share of its checks that pass, from 0 to 100.
4. A page's score is the average of its criteria, using the percentages below.
5. A site's score is the average of its pages.

85 and up works well. 70 to 84 mostly works. 55 to 69 needs work. Below 55 is hard to use.

The eight resident questions count only on service pages, where people apply, pay, register or request something. “Who can I ask?” counts on every page. The tool guesses each page's type and lets you change it.

## Checks

<!-- checks:start -->

### Legibility, 20%

Can everyone see and read it?

| Check | Weight | WCAG 2.1 |
|---|---:|---|
| Images have a description or are marked decorative | 3 | 1.1.1 Non-text content |
| Text stands out from its background | 3 | 1.4.3 Contrast (minimum) |
| The page is set up for phones and allows zoom | 3 | 1.4.4 Resize text |
| The page declares its language | 2 | 3.1.1 Language of page |
| Text is at least 12 pixels | 1 |  |
| Paragraphs are short | 2 |  |
| No long text in capitals | 1 |  |
| By hand: Open the page on a phone and zoom to 200%. Can you read all of it without scrolling sideways? | 3 | |

### Understandability, 30%

Does it make sense the first time?

| Check | Weight | WCAG 2.1 |
|---|---:|---|
| Written at about a middle-school level | 3 |  |
| Sentences are short | 2 |  |
| Few official words | 2 |  |
| Abbreviations are spelled out | 1 |  |
| Offers another language | 1 |  |
| Answers “Who can use this?” | 2 | |
| Answers “What do I need to have ready?” | 2 | |
| Answers “What does it cost?” | 2 | |
| By hand: Ask someone who does not work here to read it once. Can they say in their own words who it is for and what to do? | 3 | |

### Navigability, 20%

Can people find their way?

| Check | Weight | WCAG 2.1 |
|---|---:|---|
| The browser title describes the page | 2 | 2.4.2 Page titled |
| One main heading | 2 | 1.3.1 Info and relationships |
| Headings break up the page | 2 |  |
| Heading levels are in order | 1 | 1.3.1 Info and relationships |
| Links say where they go | 2 | 2.4.4 Link purpose |
| Every link and button has a name | 3 | 4.1.2 Name, role, value |
| Keyboard users can skip to the content | 1 | 2.4.1 Bypass blocks |
| Tables have header cells | 1 | 1.3.1 Info and relationships |
| Embedded content has a title | 1 | 4.1.2 Name, role, value |
| Tested links work | 3 |  |
| By hand: Put the mouse away. Can you reach every link and field with Tab, and always see where you are? | 3 | |

### Currency, 15%

Is it up to date?

| Check | Weight | WCAG 2.1 |
|---|---:|---|
| No past dates presented as upcoming | 3 |  |
| Headings and links name no past year | 2 |  |
| Shows a review date from the past year | 1 |  |
| By hand: Compare fees, deadlines and rules with the current ordinance, form or program manager. Do they all match? | 3 | |

### Actionability, 15%

Can people do the thing?

| Check | Weight | WCAG 2.1 |
|---|---:|---|
| A link or button starts the task | 3 |  |
| No step depends on a PDF or Word file | 2 |  |
| Form fields have labels | 3 | 3.3.2 Labels or instructions |
| Phone numbers can be tapped | 1 |  |
| Answers “When do I need to act?” | 2 | |
| Answers “How do I start?” | 2 | |
| Answers “How long will it take?” | 2 | |
| Answers “Who can I ask?” | 2 | |
| Answers “What if I am turned down or something goes wrong?” | 2 | |
| By hand: Follow the steps as a resident would, stopping before you submit. Does every step work? | 3 | |

<!-- checks:end -->

## Limits

- **An answer may be wrong or incomplete.** The tool matches sentences that look like answers and quotes them. Only a person can say whether they are right. It can also miss an answer worded in an unusual way. On 10 service pages the rules had not been tuned on, 45 of 56 quotes answered the question, in the project's own judgment. Three rules were tightened after that count.
- **It is not an accessibility audit.** It tests part of 10 of the 50 WCAG 2.1 A and AA criteria, and nothing about keyboard use, focus or captions. A high score is not proof of compliance.
- **It reads the HTML the server sends.** Content added later by scripts is missed unless you use the bookmarklet.
- **Contrast and text size need a browser.** They are left out of other scores.
- **Reading grade is an estimate.** Flesch-Kincaid counts syllables and sentence length, not meaning.
- **The weights are judgments.** Nobody has yet tested whether a higher COP-2 score means more residents finish the task. [PRODUCT.md](PRODUCT.md) describes the study that would.

Compare scores only when both use the same version, pages and page types.
