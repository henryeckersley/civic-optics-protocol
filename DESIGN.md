# Design

Civic Optics looks like US highway guide signs: the one piece of government writing everybody can read at speed. A sign tells you one thing, in plain words, and tells you what to do. Every page does the same.

`sign.css` holds the tokens and shared parts. `styles.css` and `firstvote/styles.css` add what only their pages need.

## Color

Color carries the same meaning it has on the road. Never use one of these for decoration.

| Token | Value | Means |
|---|---|---|
| `--green` | `#00694b` | Guides you. The checker, main actions, scores of 70 and up |
| `--yellow` | `#ffcd00` | Warns. Scores of 55 to 69, fix soon, the main button on a dark sign |
| `--red` | `#b0121b` | Stops you. Scores under 55, fix first |
| `--orange` | `#ff8f1c` | Work under way. The live score beside the editor |
| `--blue` | `#003f87` | Services. Everything about voting |
| `--ink`, `--soft`, `--line`, `--wash`, `--sky` | see `sign.css` | Text, quiet text, rules, quiet fills, the band behind the first signs |

A color never works alone: marks also change shape (circle passes, diamond warns, octagon fails) and scores are always written out.

## Type

Overpass, the open typeface based on US highway lettering, in one variable file in `fonts/`. Headings 800, labels 750, text 400. Its vertical metrics are changed so labels sit centered in buttons. No second typeface; code samples use the system monospace.

## Parts

- **Sign** (`.sign`): a solid panel with a thin line set in from its edge. One subject each. Never put a sign inside a sign.
- **Gantry** (`.start`): the sky band and steel truss that carry the first signs on a page. Once per page.
- **Turning sign** (`#lens`): shows what a resident hears when an official line is read. It turns once on a click, in 280 ms.
- **Lane line** (`#road`): one dash per page, yellow once that page is read. Only while a check runs.
- **Logo** (`icon.svg`): an eye on a green sign. It must read at 16 pixels.

## Rules

- Buttons say a verb and its object in two to four words.
- Do not ask people to choose a setting the tool can work out. A check reads 5 pages; the report offers 15 only when the site has more. A control that has nothing to do is hidden, not greyed out.
- Motion answers a click and lasts under 300 ms. None on keyboard actions, none when reduced motion is on.
- Text contrast is at least 4.5 to 1. Targets are at least 44 pixels.
- Label samples. Never show a number the tool did not work out.
