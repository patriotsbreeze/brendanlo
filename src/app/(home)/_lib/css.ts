/* The styles of the home page, /p/<name> and the 404. The page is a single column of
 * text, so the whole thing is one short sheet with nothing to scope, and it is sent
 * inside the page: nothing else has to arrive before the words can be drawn. */

const source = `
:root {
  --bg: #ffffff;
  --ink: #000000;
  --ink-muted: #333333;
  --rule: #e5e5e5;

  --font-sans: -apple-system, system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu,
    Cantarell, "Helvetica Neue", sans-serif;

  --measure: 640px;

  /* Light no matter what the OS prefers. This also has to be declared — with
   * no color-scheme the browser auto-darkens form controls and scrollbars for
   * dark-mode users even though the page paints light. */
  color-scheme: light;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink-muted);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  /* A long address in a saved page wraps instead of widening it. */
  overflow-wrap: break-word;
}

main {
  max-width: var(--measure);
  margin: 0 auto;
  padding: 72px 20px 96px;
}

@media (max-width: 640px) {
  main {
    padding: 40px 18px 64px;
  }
}

h1 {
  margin: 0;
  color: var(--ink);
  font-size: 1.8rem;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

h2 {
  margin: 32px 0 8px;
  color: var(--ink);
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5;
}

p {
  margin: 0 0 10px;
}

a {
  color: var(--ink);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
  transition: opacity 0.15s ease;
}

/* Only with a mouse: a phone keeps :hover on whatever was tapped last. */
@media (hover: hover) {
  a:hover {
    opacity: 0.55;
  }
}

/* A press shows at once, and fades back. */
a:active {
  opacity: 0.35;
  transition: none;
}

a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
  border-radius: 1px;
}

/* The header line: name left, one nav link right, baselines aligned. */
.headerRow {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 4px;
}

.headerRow .aside {
  font-size: 0.875rem;
  color: var(--ink-muted);
}

.links {
  margin-bottom: 14px;
}

/* Room for a finger around these short links, 40px tall in all, without moving
 * anything. More below than above: when the row wraps, later links lie on top, and
 * reaching further up would cover the middle of the ones in the line above. */
.links a,
.footer a {
  position: relative;
}

.links a::after,
.footer a::after {
  content: "";
  position: absolute;
  inset: -8px -5px -14px;
}

/* Separator between the inline link list items. A real character rather than a
 * border so it wraps with the text on narrow screens. --rule is tuned for
 * hairlines and disappears at text size, so this takes the body ink. */
.links .sep {
  color: var(--ink-muted);
  padding: 0 5px;
}

.bio {
  margin-bottom: 4px;
}

/* Bullets sit in the left margin rather than indenting the text, so every line
 * of prose starts on the same axis as the headings above it. */
ul {
  margin: 0 0 10px;
  padding-left: 18px;
  list-style: disc;
}

li {
  margin-bottom: 6px;
}

li::marker {
  color: var(--ink);
}

/* Nested takes: a hollow marker, so the second level reads as a footnote to the
 * claim above it rather than a sibling claim. */
li > ul {
  margin: 6px 0 0;
  list-style: circle;
}

li > ul > li:last-child {
  margin-bottom: 0;
}

.footer {
  margin-top: 40px;
  padding-top: 16px;
  border-top: 1px solid var(--rule);
  font-size: 0.8125rem;
  color: var(--ink-muted);
}

@media (prefers-reduced-motion: reduce) {
  a {
    transition: none;
  }
}
`;

/** Without the comments and the line breaks. */
export const CSS = source
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .trim();
