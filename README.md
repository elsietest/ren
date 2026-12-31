# ren

Mythic names for the things you ship. Describe the product or feature you're
naming, pick a mythology, and ren finds a figure whose story fits, along with:

- **Uniqueness score**: how many GitHub repositories and npm packages already
  use the name (live lookups, cached for 24 hours in your browser), and whether
  the name is free on npm.
- **Relatedness score**: how well the figure's themes match what you described,
  with the shared themes listed.

**Surprise me** skips the mythology picker and pulls from any culture, picking
the best fit across all of them when you've described something.

Suggestions aim to be conceptually related: ren picks the best-fitting figure
in the chosen mythology (with a little variety among near-equal fits), and each
**Another one** moves down the ranking. If the chosen mythology only has a loose
fit, ren points to a closer match in another one.

In ancient Egypt, a person's *ren* was their name, a part of the soul that lived
on as long as it was spoken.

## How it works

It's a static site with no build step and no dependencies.

| File | What it does |
| --- | --- |
| `data.js` | ~200 figures from 12 mythologies, each tagged with themes (messenger, memory, guard, forge…) |
| `engine.js` | Maps words in your description to themes (with light stemming, and generic words like *tool* or *app* down-weighted), matches words against each figure's story, ranks and picks names, computes scores |
| `app.js` | UI: culture picker, generation, GitHub/npm lookups, shortlist and history |
| `engine.test.mjs` | Tests for the dataset and engine |

Uniqueness uses the unauthenticated GitHub search API, which allows about 10
searches a minute per visitor. When it's rate limited, ren says so and shows
the npm part of the score only.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. (ES modules don't load from `file://`.)

## Test

```bash
node --test
```

On every pull request to `main`, [Chainguard Checks](https://www.chainguard.dev/docs/chainguard/checks) checks the syntax of each script and runs the tests. The checks are defined in [`.chainguard/ci.yaml`](.chainguard/ci.yaml).

## Add a figure or a keyword

- Figures: add an entry to `FIGURES` in `data.js` using tags from `TAGS`.
- Keywords: add a software term to `KEYWORDS` in `engine.js` with the themes it
  suggests. Keys of 4+ characters match word prefixes (`authent` matches
  `authentication`); shorter keys match whole words.
