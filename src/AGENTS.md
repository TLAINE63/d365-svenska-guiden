# src
- Mobile width: touch text fields are 16px (iPhone focus zoom), nowrap name spans wrap under 640px and html/body clip overflow-x; `\u00A0` in JSX props needs {"..."}.
- Top spacing under the fixed menu uses `nav-offset` (page opens with its own padded band) or `page-top` (content starts directly, 32px air), both driven by `--site-nav-h` in index.css; never hard-code pt-24/pt-28 against the menu, so a menu height change is one edit.
- Public pages use the 72rem grid (max-w-6xl); text pages get readable lines via `text-page`/`split-row` (heading left, text right on desktop) and only article bodies keep a narrower reading column (Thomas 2026-12-08).
- Heading-like text that is not h1–h6 (large bold p/div, legend, summary) is balanced by the base rule in index.css; add `data-heading` for other cases instead of manual line breaks.

