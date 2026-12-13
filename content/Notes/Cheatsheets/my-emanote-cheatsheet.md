---
title: "My Emanote cheatsheet"
tags:
  - blogging
date: 2026-04-08
---

# My Emanote cheatsheet

> [!warning] Archived
> This cheatsheet documents [[setting-up-emanote|Emanote]], which I used as the generator for an earlier version of this site. 

Uses standard Markdown.

## Frontmatter

YAML metadata at the top of the file, between `---` fences:

```yaml
---
title: My nerdy blog page
date: 2023-03-08
order: -5
slug: my-nerdy-blog-page
tags:
  - blog
---
```

- `title` — the page title.
- `date` — ISO format `YYYY-MM-DD`. Naming files `2023-03-08.md` sorts them chronologically.
- `order` — sidebar positioning (lower = higher up).
- `slug` — controls the URL.
- `tags` — group content; each tag gets its own RSS feed.

## Local images

`![Ama Dablam](../static/ama-dablam.jpeg)`

![Ama Dablam](../static/ama-dablam.jpeg)

## Emoji

GitHub-style emoji shortcodes: see [Complete list of github markdown emoji markup](https://gist.github.com/rxaviers/7360908).

Example: `:rocket:` renders as 🚀.

## Adding classes etc to fenced divs

Emanote's fenced-div attribute syntax is documented in [commonmark-hs attribute extension](https://github.com/jgm/commonmark-hs/blob/master/commonmark-extensions/test/attributes.md).

Example — applying an id and a class to a heading:

```markdown
# Heading {#my-id .my-class}
```

And to a fenced div:

```markdown
::: {.my-class}
content
:::
```

---

## LINKS

- Emanote — <https://emanote.srid.ca/>
- Pandoc Markdown — <https://pandoc.org/MANUAL.html#pandocs-markdown>
- commonmark-hs attributes extension — <https://github.com/jgm/commonmark-hs/blob/master/commonmark-extensions/test/attributes.md>
- Obsidian callouts — <https://help.obsidian.md/callouts>
- GitHub emoji shortcodes — <https://gist.github.com/rxaviers/7360908>

