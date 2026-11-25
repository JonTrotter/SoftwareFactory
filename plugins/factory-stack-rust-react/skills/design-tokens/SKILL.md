---
name: design-tokens
description: Use when setting up or changing a project's design tokens, theme colors, typography or spacing for a React + Tailwind v4 + shadcn app. Keeps design/tokens/tokens.json (W3C DTCG) as the single source of truth and generates the CSS variables, Tailwind theme and text utilities from it, with a staleness check in the build.
---

# Design tokens → CSS

## The contract

- `design/tokens/tokens.json` follows the W3C DTCG format and is the only place values are defined. Its top-level groups are:
  - `primitive` (raw palette and scales)
  - `light.color` and `dark.color` (semantic roles that reference primitives as `{primitive.blue.600}`)
  - `typography`, `radius`, `layout` and `shadow`
- The generated `apps/web/src/styles/tokens.css` is never edited by hand. It contains:
  - light colors on `:root`
  - dark colors under both `:root[data-theme="dark"]` and `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])`
  - an `@theme inline` block mapping `--color-*` to the variables, so Tailwind utilities like `bg-background` work
  - one `@utility text-<style>` per typography token
- UI code uses only the generated utilities. Hard-coded hex values, pixel sizes or font sizes are review failures.

## Wiring a project

```jsonc
// apps/web/package.json
"scripts": {
  "tokens": "node <path-to>/build-tokens.mjs",
  "tokens:check": "node <path-to>/build-tokens.mjs --check",
  "build": "npm run tokens:check && tsc -b && vite build"
}
```

Copy `scripts/build-tokens.mjs` into the project at `tools/tokens/build.mjs` (a copy keeps Docker builds self-contained), or run it from the plugin path during development. It reads paths relative to the current directory, and `--src` and `--out` override the defaults.

`src/index.css` imports `tailwindcss`, then `./styles/tokens.css`, and declares the dark variant:
`@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));`

## Changing tokens

1. Edit `tokens.json`. Keep the light and dark role names identical.
2. Run `npm run tokens`.
3. Check contrast: text roles need at least 4.5:1 against their background, and UI and focus roles at least 3:1, in both themes.
4. If the project keeps a design file such as Penpot, re-sync it.
