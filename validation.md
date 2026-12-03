# Validation

Last re-run on 2026-12-03 on Linux with Node.js 22.23.5, npm 10.9.9, TypeScript 5.9.3, Vitest 5.1.0, Vite 7.3.8 and jsdom 25.0.1. The Chromium checks below were made earlier with Chromium 153 driven by Playwright and were not repeated after the fixes, which do not change the output for the sizes checked there. The package has no runtime dependencies.

## Commands Run

```bash
npm test                                             # vitest run
npm run lint                                         # tsc --noEmit
npm run build                                        # tsc -p tsconfig.json
node dist/bin.js --preset card --width 300 --height 200 > examples/card.svg
node dist/bin.js --preset article --react --name ArticleSkeleton > examples/ArticleSkeleton.tsx
node dist/bin.js --preset list --responsive --base "#e2e8f0" --highlight "#f8fafc"
node dist/bin.js --preset bogus                      # exit 2
node dist/bin.js --preset card --out /nonexistent/x.svg   # exit 1
```

The full release check, run in a clean copy of the folder:

```bash
npm ci && npm run build && npm test && npm run lint && npm pack && npm audit --audit-level=low   # exit 0
```

## Output Produced

- `npm test`: `Test Files  5 passed (5)`, `Tests  47 passed (47)`:
  - layout validation (including text blocks that run off the canvas and malformed shapes), text-block expansion, and presets at eight sizes each, including short and narrow ones, checked to stay inside their boxes (`tests/layout.test.ts`);
  - SVG and React output, including reduced motion, deterministic ids, escaping, responsive class, JSX attribute names, PascalCase names, and labels that must stay text in the TSX (compiled with TypeScript and read back) (`tests/render.test.ts`);
  - the CLI's output, file writing (and exit 1 when the file cannot be written), layout files, and exit codes (`tests/cli.test.ts`);
  - well-formed XML for every preset under three option sets, parsed by jsdom's SVG-aware `DOMParser` (`tests/dom.test.ts`);
  - golden outputs for `examples/card.svg` and `examples/ArticleSkeleton.tsx` (`tests/golden.test.ts`).
- `npm run lint`: no errors. `npm audit --audit-level=low`: `found 0 vulnerabilities` (the lockfile now pins `ws` 8.23.1, a jsdom dependency; 8.22.0 carried a high-severity advisory).
- Size: the library as a minified esbuild bundle of `src/index.ts` is **3,238 bytes gzipped**, under the plan's 5 KB target. (The unminified `dist/*.js` without `bin.js` is 5,893 bytes gzipped.)
- `npm run build`: emits `dist/` including `bin.js`.
- `npm pack`: `skeleton-loader-generator-0.1.0.tgz`, package size 9.9 kB, unpacked 31.4 kB, 15 files.
- `--out /nonexistent/x.svg` exits 1 with `skel-gen: cannot write /nonexistent/x.svg: ENOENT: no such file or directory, ...`.
- `examples/card.svg` and `examples/ArticleSkeleton.tsx` were regenerated and are byte-for-byte unchanged.
- `--preset bogus` exits 2 with `skel-gen: unknown preset bogus`.
- The responsive run produces `class="skel-root"` and `width="100%"` on the root element.

## Real browser check (Chromium 153, throwaway pages, not committed)

- Shimmer: the generated `card.svg` was loaded with the default motion setting. One animation ran (`skel-shimmer-…`, 1.5 s, linear), and the band's transform moved from `translateX(-300px)` to `translateX(-99.99px)` in 500 ms, which is the expected 400 px per second for a 600-unit sweep over 1.5 s.
- Reduced motion: with `reducedMotion: "reduce"`, `document.getAnimations()` was empty and the band did not move; the screenshot shows the grey shapes with no highlight.
- Responsive: the `--preset list --responsive` SVG in containers 160, 400, and 1200 px wide rendered 160 x 107, 400 x 267, and 1200 x 800 px: the 3:2 shape is kept at every width.
- React output: the generated `ArticleSkeleton.tsx` and a generated responsive `ListSkeleton.tsx` type-check under strict mode against React 18 types and render with `react-dom/server`, keeping `className` and `width="100%"`.

## Clean-stage run and tarball install

A clean copy of the folder ran `npm ci && npm run build && npm test && npm run lint && npm pack && npm audit --audit-level=low` with exit code 0 (47 tests passed, `found 0 vulnerabilities`). The packed tarball was then installed into an empty scratch project (Node.js 22.23.5, no build step): a plain Node import of `skeleton-loader-generator` listed the documented exports (`LayoutError, PRESET_NAMES, assertValid, blockHeight, buildTree, expand, generateReactComponent, generateSvgElement, generateSvgString, presets, validate`), and `npx skel-gen --preset card` printed the card SVG from that install.

## Bugs found and fixed during validation

- The CLI generated the React component outside its error handling, so an invalid component name would have thrown instead of exiting 2. Fixed; a test covers it.
- The React root would have carried two `className` attributes for a responsive layout (the generated `skel-root` class and the consumer's `className`). The root now emits one merged expression, and a test checks it.
- Text blocks were never checked against the viewBox, so a layout whose text ran off the canvas passed validation, and the `card`, `article`, `profile` and `generic` presets did exactly that at short heights (for example `card` at 300 x 60). The validator now checks the full block height, and those presets shrink their text lines to fit. The `list` preset sized its avatars from the row height alone, so tall, narrow lists put them outside the box; avatars are now also capped by the width. Default-size output is unchanged.
- The React writer treated any value wrapped in braces as code, so a label such as `{alert(1)}` became a JSX expression in the generated file, and labels with `"` or `\` produced invalid or altered TSX. Values that are not plain text are now written as JS string expressions; only the generated root `className` is written as code.
- A `null` shape, a non-object layout, an infinite width, a fractional `lines`, a non-numeric `gap` or `rx` crashed the validator or wrote `NaN` into the SVG. They are now reported as layout problems (exit 2 in the CLI).
- A failed `--out` write crashed the CLI with a stack trace. It now prints one line and exits 1.

## Why the output is correct

- The card preset has a 300×120 image block (60% of 200) and three 10-point lines at 132, 148, and 164, with the last line at 60% width. That matches the test and the file.
- A circle with bounding box (10, 10, 40, 20) has its centre at (30, 20) and radius 10, as the test checks.
- The shimmer keyframes run from `translateX(-W)` to `translateX(W)` with W the viewBox width. The band starts at x = 0 with half-width, so it sweeps across the whole viewBox and clears it at both ends.
- Under `prefers-reduced-motion: reduce` the animation is `none`, so the band rests at its static transform (`translate(-W/2 0)`), which is outside the viewBox. No highlight is visible.
- The XML check is a real parse: a stray `&` or `<` in a label would produce a `parsererror`, and the label test covers it.

## Not Verified

- Browsers other than Chromium.
- The React output in a running React app in a browser (it was type-checked and server-rendered).
- Smoothness of the shimmer by eye (the transform was measured, not watched).
