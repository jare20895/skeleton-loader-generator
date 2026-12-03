# skeleton-loader-generator

`skeleton-loader-generator` writes animated SVG skeleton loaders. Pick a preset (card, table row, profile, article, form, list, or generic) or describe your own layout in JSON, and get back an SVG string, an SVG DOM element, or a React component. The shimmer is a CSS animation clipped to the placeholder shapes, so it needs no JavaScript and stops for users who prefer reduced motion. The package has no runtime dependencies.

## Safe Public Boundary

Generates markup from numbers and colours you give it. It makes no network requests and stores nothing. The output is static SVG or TSX source.

## Install

This project is distributed as source on GitHub and is not published to npm. Build a tarball and install it into your project:

```bash
git clone https://github.com/jare20895/skeleton-loader-generator
cd skeleton-loader-generator
npm ci
npm run build
npm pack
npm install /absolute/path/to/skeleton-loader-generator/skeleton-loader-generator-0.1.0.tgz
npx skel-gen --preset card
```

Requires Node.js 20 or later for the CLI and the string output. `generateSvgElement` needs a DOM (a browser, or jsdom in tests).

## CLI

```bash
skel-gen (--preset NAME | --layout FILE.json) [options]
```

| Option | Default | Meaning |
| --- | --- | --- |
| `--preset NAME` | | `card`, `table-row`, `profile`, `article`, `form`, `list`, or `generic`. |
| `--layout FILE` | | A layout in JSON (see below). Give exactly one of `--preset` or `--layout`. |
| `--width N`, `--height N` | 300, 200 | The viewBox size. |
| `--base COLOUR` | `#e5e7eb` | Placeholder colour (hex). |
| `--highlight COLOUR` | `#f9fafb` | Shimmer colour (hex). |
| `--no-animate` | off | Static skeleton. |
| `--responsive` | off | Full width of the container; height follows the viewBox. |
| `--label TEXT` | `Loading` | The accessible label. |
| `--react` | off | Write a React component (TSX) instead of SVG. |
| `--name NAME` | `SkeletonLoader` | The component name (PascalCase). |
| `--out FILE` | stdout | Write to a file. |

```bash
npx skel-gen --preset card --width 300 --height 200 > card.svg
npx skel-gen --preset article --react --name ArticleSkeleton > ArticleSkeleton.tsx
npx skel-gen --preset list --responsive --base "#e2e8f0" --highlight "#f8fafc"
```

Exit codes: 0 written, 1 the `--out` file could not be written, 2 usage error or invalid layout.

## Library

```ts
import { presets, generateSvgString, generateReactComponent, generateSvgElement } from "skeleton-loader-generator";

const layout = presets.card({ width: 320, height: 180, baseColor: "#e5e7eb" });
const svg = generateSvgString(layout);            // a string to inline or write to a file
const element = generateSvgElement(layout);       // an SVGSVGElement in a browser
const tsx = generateReactComponent(layout, { name: "CardSkeleton" });
```

## Layout format

```json
{
  "width": 300,
  "height": 200,
  "shapes": [
    { "type": "rect", "x": 0, "y": 0, "width": 300, "height": 120, "rx": 8 },
    { "type": "circle", "x": 0, "y": 130, "width": 40, "height": 40 },
    { "type": "text-line", "x": 52, "y": 140, "width": 200, "height": 10 },
    { "type": "text-block", "x": 0, "y": 170, "width": 300, "lines": 2, "lineHeight": 8 }
  ],
  "baseColor": "#e5e7eb",
  "highlightColor": "#f9fafb",
  "animate": true,
  "responsive": false,
  "label": "Loading"
}
```

- `circle` takes a bounding box; the circle is centred in it with the smaller side as its diameter.
- `text-block` becomes `lines` text lines with spacing and a shorter last line.
- `lines` must be a whole number; `gap` (optional, at least 0) defaults to 0.6 × `lineHeight`.
- Every shape, including the full height of each text block, must sit inside the viewBox. The validator lists every problem at once.
- The React output writes the label and every other value as a string, so a label such as `{x}` or one with quotes stays text.

## Presets

| Preset | Shapes |
| --- | --- |
| `card` | An image block over three text lines. |
| `table-row` | Five cells across one row. |
| `profile` | A round avatar with two lines. |
| `article` | A title, a subtitle, and six lines of body text of varied length. |
| `form` | Four labelled inputs and a button. |
| `list` | Five rows, each with an avatar and two lines. |
| `generic` | A block over two lines. |

At small heights the presets shrink their text lines so that every shape stays inside the box.

## Non-goals

- Matching the exact layout of your real content. A skeleton is an approximation.
- Reading YAML layouts (JSON only in v0.1.0; see `backlog.md`).
- Shipping a demo page or a visual gallery (see `issues.md`).

## Development

```bash
npm install
npm run build
npm test
npm run lint
```

See [validation.md](validation.md) for the executed evidence, [issues.md](issues.md) for known defects, and [backlog.md](backlog.md) for planned work.
