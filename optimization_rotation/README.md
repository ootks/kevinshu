# reveal.js presentation template

A blank copy of the lecture-slide setup: Solarized Light theme, the shared
slide styles, and MathJax with custom macros.

## Start a new set of presentations

1. Copy this whole directory somewhere new.
2. Copy `template.html` to a new file (e.g. `lecture1.html`) and replace the
   sample slides. Each sample slide has a comment naming the pattern it shows.
3. Add a link to the new file in `index.html`.

Open the `.html` file in a browser to present. reveal.js itself is loaded from
a CDN, so the slides need an internet connection.

## Files

- `template.html` - sample deck: title slide, topic stacks, fragments, math,
  theorem box, text beside a figure, pseudocode, wide slide, stacked figures
- `index.html` - landing page listing the presentations
- `styles/solarized.css` - reveal.js theme
- `styles/style.css` - slide helper classes (`flexbox`, `theorem-box`,
  `pseudocode`, `fig`, `fs-26`, `fullscreen`, color classes, ...)
- `scripts/init.js` - reveal.js options and MathJax macros, shared by all decks
- `images/` - figures; `placeholder.svg` is only used by the template
