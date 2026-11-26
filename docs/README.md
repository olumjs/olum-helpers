# Writing these docs

Each `.md` file in this folder is one page of the Olum Helpers docs. This README is not a page.

These pages follow the same rules as the other Olum packages' docs (`olum`, `olum-router`, `olum-store`, `olum-transition`), so they can be published the same way.

## File names are URLs

`selector.md` is the `selector` page, linked as `/docs/selector`. **Renaming a file changes its URL** and breaks links to it. Only rename when it's really worth it.

Use lowercase words joined by `-`: `share-data.md`, not `Share-Data.md`.

## Frontmatter (required)

```yaml
---
title: $ Selector   # page <h1> + sidebar label
group: DOM          # sidebar heading
order: 20           # sort order, inside this package only
---
```

- Use steps of 10 so a page can be added in between.
- Groups appear in the order of their **first** page.
- Quote a `title` that contains a `:`, like `title: "Events: on, off & emit"`.

Current pages:

| order | file | group |
|-------|------|-------|
| 10 | `get-started.md` | Getting Started |
| 20 | `selector.md` | DOM |
| 30 | `events.md` | DOM |
| 40 | `toggle.md` | DOM |
| 50 | `strings.md` | Utilities |
| 60 | `debug.md` | Utilities |
| 70 | `translations.md` | Translations |
| 80 | `origin.md` | HTTP |
| 90 | `progress.md` | HTTP |
| 100 | `share-data.md` | Guides |
| 110 | `quick-reference.md` | Reference |

## The first paragraph is the page description

The page's first paragraph becomes its `<meta name="description">` (cut at ~155 characters). So start every page with **one plain sentence that sums it up**, not a callout, table, heading or code block.

## Links

- Same package: `/docs/<slug>`, e.g. `[$ Selector](/docs/selector)`.
- Another package: `/docs/<pkg>/<slug>`, e.g. `[onMount](/docs/core/lifecycle)` or `[global store](/docs/store/global-store)`.
- A section: `/docs/translations#switch-language`. Anchors are GitHub-style: lowercase, punctuation removed, each space becomes `-`.

## Markdown

GitHub-flavored markdown: paragraphs, `**bold**`, `` `code` ``, lists and tables. Raw HTML in the text is shown as text, never rendered.

### Code blocks

````
```js title="app.js"
const { $ } = helpers;
```
````

- `title="…"` is shown as the file name above the block.
- Highlighted languages: `html`, `js`, `json`, `ts`, `jsx`. Anything else (`bash`, `text`, `css`) is plain.
- Use a **4-backtick** fence when the code itself contains backticks.
- Start examples from `import helpers from "olum-helpers"` and `const { … } = helpers;` the first time a page uses a helper.

### Callouts

| Directive   | Box     | Default title |
|-------------|---------|---------------|
| `:::tip`    | green   | Tip           |
| `:::note`   | neutral | Note          |
| `:::warn`   | yellow  | Heads up      |
| `:::danger` | red     | Careful       |

A custom title and icon are optional:

```
:::tip[The one rule to remember]
Body markdown here…
:::

:::danger{icon="🔒"}
Never put text a user typed into innerHTML.
:::
```

## Style

Write for a beginner who knows HTML, CSS and a little JavaScript:

- One-sentence intro, then an example, then a short "Good to know" list.
- Short sentences and everyday words ("the page reloads", not "a navigation is triggered").
- Show ✓ / ✗ examples for common mistakes.
- Describe what the code really does. When the code changes, update the page in the same commit.

## Translations

Each page can have translations next to it: `selector.zh-cn.md`, `selector.ja.md`, `selector.es.md`, `selector.pt-br.md`. The plain `selector.md` is English and is the source.

A translation keeps the English page's shape so the two can be compared:

- **Frontmatter:** translate `title` and `group`, keep `order`. `source:` is the first 12 hex characters of the English file's sha256 at the time of translating.
- **Code blocks stay byte-for-byte English**, comments included.
- **Same headings, same order, same levels.** Each ends with `{#id}`, the English heading's anchor, so `/docs/selector#when-nothing-matches` works in every language.
- **Links and URLs stay as they are.** Translate only the link text.

The `docs-i18n.js` script in `template-compiler/scripts` checks these rules for the other packages' docs.
