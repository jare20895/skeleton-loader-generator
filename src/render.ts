import { assertValid, expand, type ExpandedShape, type Layout } from "./layout.js";

/** A small element tree that both the SVG string and the React source are written from. */
export interface El {
  tag: string;
  attrs: Record<string, string>;
  children: (El | string)[];
}

const DEFAULT_BASE = "#e5e7eb";
const DEFAULT_HIGHLIGHT = "#f9fafb";
const SHIMMER_SECONDS = 1.5;

/** A deterministic id for one layout, so repeated renders produce identical markup. */
function layoutId(layout: Layout): string {
  let hash = 5381;
  const text = JSON.stringify(layout);
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

function el(tag: string, attrs: Record<string, string | number | undefined>, children: (El | string)[] = []): El {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(attrs)) if (value !== undefined) cleaned[key] = String(value);
  return { tag, attrs: cleaned, children };
}

function num(n: number): string {
  return String(Math.round(n * 100) / 100);
}

function shapeEl(shape: ExpandedShape): El {
  if (shape.type === "circle") {
    return el("circle", {
      cx: num(shape.x + shape.width / 2),
      cy: num(shape.y + shape.height / 2),
      r: num(Math.min(shape.width, shape.height) / 2),
    });
  }
  const rx = shape.type === "text-line" ? shape.height / 2 : shape.type === "rect" ? shape.rx : undefined;
  return el("rect", { x: num(shape.x), y: num(shape.y), width: num(shape.width), height: num(shape.height), rx: rx === undefined ? undefined : num(rx) });
}

/** Build the element tree for one layout. */
export function buildTree(layout: Layout): El {
  assertValid(layout);
  const id = layoutId(layout);
  const base = layout.baseColor ?? DEFAULT_BASE;
  const highlight = layout.highlightColor ?? DEFAULT_HIGHLIGHT;
  const shapes = expand(layout.shapes).map(shapeEl);
  const animate = layout.animate ?? true;
  const label = layout.label ?? "Loading";
  const rootAttrs: Record<string, string | undefined> = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: `0 0 ${num(layout.width)} ${num(layout.height)}`,
    role: "img",
    "aria-label": label,
    class: layout.responsive ? "skel-root" : undefined,
    width: layout.responsive ? "100%" : num(layout.width),
    height: layout.responsive ? undefined : num(layout.height),
    preserveAspectRatio: "xMidYMid meet",
  };
  const children: El[] = [];
  if (layout.responsive) {
    children.push(el("style", {}, [".skel-root{display:block;height:auto}"]));
  }
  if (animate) {
    const band = layout.width * 0.5;
    const css = [
      `@keyframes skel-shimmer-${id}{from{transform:translateX(${num(-layout.width)}px)}to{transform:translateX(${num(layout.width)}px)}}`,
      `.skel-shine-${id}{animation:skel-shimmer-${id} ${SHIMMER_SECONDS}s linear infinite}`,
      `@media (prefers-reduced-motion: reduce){.skel-shine-${id}{animation:none}}`,
    ].join("");
    children.push(el("style", {}, [css]));
    children.push(
      el("defs", {}, [
        el("clipPath", { id: `skel-clip-${id}` }, shapes),
        el("linearGradient", { id: `skel-grad-${id}`, x1: "0", x2: "1", y1: "0", y2: "0" }, [
          el("stop", { offset: "0", "stop-color": highlight, "stop-opacity": "0" }),
          el("stop", { offset: "0.5", "stop-color": highlight, "stop-opacity": "1" }),
          el("stop", { offset: "1", "stop-color": highlight, "stop-opacity": "0" }),
        ]),
      ]),
    );
    children.push(el("g", { fill: base }, shapes));
    children.push(
      el("g", { "clip-path": `url(#skel-clip-${id})` }, [
        el("rect", {
          class: `skel-shine-${id}`,
          x: "0",
          y: "0",
          width: num(band),
          height: num(layout.height),
          fill: `url(#skel-grad-${id})`,
          transform: `translate(${num(-band)} 0)`,
        }),
      ]),
    );
  } else {
    children.push(el("g", { fill: base }, shapes));
  }
  return el("svg", rootAttrs, children);
}

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(text: string): string {
  return escapeText(text).replace(/"/g, "&quot;");
}

/** The SVG as a string, ready to inline in HTML or write to a file. */
export function generateSvgString(layout: Layout): string {
  const tree = buildTree(layout);
  const write = (node: El | string, indent: string): string => {
    if (typeof node === "string") return escapeText(node);
    const attrs = Object.entries(node.attrs).map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join("");
    if (node.children.length === 0) return `${indent}<${node.tag}${attrs}/>`;
    const inner = node.children.map((c) => (typeof c === "string" ? escapeText(c) : "\n" + write(c, indent + "  ")));
    const closing = node.children.every((c) => typeof c === "string") ? "" : "\n" + indent;
    return `${indent}<${node.tag}${attrs}>${inner.join("")}${closing}</${node.tag}>`;
  };
  return write(tree, "") + "\n";
}

/** The SVG as a DOM element. Needs a browser (or a DOM such as jsdom) for DOMParser. */
export function generateSvgElement(layout: Layout): SVGSVGElement {
  if (typeof DOMParser === "undefined") throw new Error("generateSvgElement needs a DOM (DOMParser is not available)");
  const doc = new DOMParser().parseFromString(generateSvgString(layout), "image/svg+xml");
  return doc.documentElement as unknown as SVGSVGElement;
}

const JSX_ATTR: Record<string, string> = {
  class: "className",
  "stop-color": "stopColor",
  "stop-opacity": "stopOpacity",
  "clip-path": "clipPath",
  "preserveAspectRatio": "preserveAspectRatio",
};

/**
 * A JSX attribute. Plain values are written as JSX string literals, which have no escapes and decode HTML entities,
 * so any value with a quote, `&`, backslash, brace, angle bracket or line break is written as a JS string expression.
 * Only the names in `raw` are written as they are (generated expressions such as the root's className).
 */
function jsxAttr(name: string, value: string, raw: boolean): string {
  if (raw) return ` ${name}=${value}`;
  return /^[^"&\\{}<>\r\n\u2028\u2029]*$/.test(value) ? ` ${name}="${value}"` : ` ${name}={${JSON.stringify(value)}}`;
}

function jsxWrite(node: El | string, indent: string, raw: ReadonlySet<string> = new Set()): string {
  if (typeof node === "string") return `{${JSON.stringify(node)}}`;
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => jsxAttr(JSX_ATTR[k] ?? k, v, raw.has(k)))
    .join("");
  if (node.children.length === 0) return `${indent}<${node.tag}${attrs} />`;
  const inner = node.children.map((c) => (typeof c === "string" ? jsxWrite(c, "") : "\n" + jsxWrite(c, indent + "  ")));
  const closing = node.children.every((c) => typeof c === "string") ? "" : "\n" + indent;
  return `${indent}<${node.tag}${attrs}>${inner.join("")}${closing}</${node.tag}>`;
}

/** A React component (TSX source) that renders the skeleton. The root takes a `className` prop. */
export function generateReactComponent(layout: Layout, options: { name?: string } = {}): string {
  const name = options.name ?? "SkeletonLoader";
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) throw new Error(`component name must be PascalCase, got ${name}`);
  const tree = buildTree(layout);
  // The root merges the generated class (responsive layouts) with the consumer's className.
  const generated = tree.attrs.class;
  delete tree.attrs.class;
  tree.attrs.className = generated
    ? `{[${JSON.stringify(generated)}, props.className].filter(Boolean).join(" ")}`
    : "{props.className}";
  const body = jsxWrite(tree, "    ", new Set(["className"]));
  return [
    `export interface ${name}Props {`,
    "  className?: string;",
    "}",
    "",
    `export function ${name}(props: ${name}Props) {`,
    "  return (",
    body,
    "  );",
    "}",
    "",
  ].join("\n");
}
