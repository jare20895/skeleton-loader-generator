/**
 * The declarative layout: shapes in a viewBox. `text-block` is expanded into `text-line` shapes by `expand`.
 * Everything here is pure, so the generator can be tested without a browser.
 */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RectShape extends Box {
  type: "rect";
  rx?: number;
}

export interface CircleShape {
  type: "circle";
  /** Bounding box of the circle; the circle is centred in it with a radius of half the smaller side. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextLineShape extends Box {
  type: "text-line";
}

export interface TextBlockShape {
  type: "text-block";
  x: number;
  y: number;
  width: number;
  lines: number;
  lineHeight: number;
  gap?: number;
}

export type Shape = RectShape | CircleShape | TextLineShape | TextBlockShape;
export type ExpandedShape = RectShape | CircleShape | TextLineShape;

export interface Layout {
  width: number;
  height: number;
  shapes: Shape[];
  baseColor?: string;
  highlightColor?: string;
  animate?: boolean;
  responsive?: boolean;
  label?: string;
}

export class LayoutError extends Error {}

const COLOR = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const positive = (n: unknown): boolean => typeof n === "number" && Number.isFinite(n) && n > 0;

export function validate(layout: Layout): string[] {
  const problems: string[] = [];
  if (!isObject(layout)) return ["layout must be an object"];
  const sized = positive(layout.width) && positive(layout.height);
  if (!sized) problems.push("width and height must be positive finite numbers");
  if (layout.baseColor !== undefined && !COLOR.test(String(layout.baseColor))) problems.push(`baseColor ${layout.baseColor} is not a hex colour`);
  if (layout.highlightColor !== undefined && !COLOR.test(String(layout.highlightColor))) problems.push(`highlightColor ${layout.highlightColor} is not a hex colour`);
  if (layout.label !== undefined && typeof layout.label !== "string") problems.push("label must be a string");
  if (!Array.isArray(layout.shapes)) {
    problems.push("shapes must be a list");
    return problems;
  }
  layout.shapes.forEach((shape, i) => {
    if (!isObject(shape)) {
      problems.push(`shape ${i + 1}: must be an object`);
      return;
    }
    const where = `shape ${i + 1} (${shape.type})`;
    if (!["rect", "circle", "text-line", "text-block"].includes(shape.type)) {
      problems.push(`${where}: unknown type`);
      return;
    }
    if (![shape.x, shape.y, shape.width].every((n) => typeof n === "number" && Number.isFinite(n)) || !(shape.width > 0)) {
      problems.push(`${where}: needs a finite x, y and a positive width`);
      return;
    }
    let height: number;
    if (shape.type === "text-block") {
      if (!Number.isInteger(shape.lines) || shape.lines < 1 || !positive(shape.lineHeight)) {
        problems.push(`${where}: lines must be a positive whole number and lineHeight a positive number`);
        return;
      }
      if (shape.gap !== undefined && !(typeof shape.gap === "number" && Number.isFinite(shape.gap) && shape.gap >= 0)) {
        problems.push(`${where}: gap must be a number of 0 or more`);
        return;
      }
      height = blockHeight(shape.lines, shape.lineHeight, shape.gap);
    } else {
      if (!positive(shape.height)) {
        problems.push(`${where}: height must be positive`);
        return;
      }
      if (shape.type === "rect" && shape.rx !== undefined && !(typeof shape.rx === "number" && Number.isFinite(shape.rx) && shape.rx >= 0)) {
        problems.push(`${where}: rx must be a number of 0 or more`);
      }
      height = shape.height;
    }
    // A small tolerance absorbs floating-point error in computed sizes (for example 0.1 + 0.2).
    const eps = 1e-9;
    if (sized && (shape.x < 0 || shape.y < 0 || shape.x + shape.width > layout.width + eps || shape.y + height > layout.height + eps)) {
      problems.push(`${where}: extends outside the ${layout.width}x${layout.height} viewBox`);
    }
  });
  return problems;
}

/** Check a layout and throw with every problem listed. */
export function assertValid(layout: Layout): void {
  const problems = validate(layout);
  if (problems.length > 0) throw new LayoutError(problems.join("; "));
}

/** Expand text blocks into text lines. The last line is shorter, and the other lines vary a little, so it reads as text. */
export function expand(shapes: Shape[]): ExpandedShape[] {
  const out: ExpandedShape[] = [];
  for (const shape of shapes) {
    if (shape.type !== "text-block") {
      out.push(shape);
      continue;
    }
    const gap = shape.gap ?? shape.lineHeight * 0.6;
    const pattern = [1, 0.92, 0.97, 0.85, 0.94, 0.7];
    for (let i = 0; i < shape.lines; i++) {
      const share = i === shape.lines - 1 ? 0.6 : pattern[i % pattern.length];
      out.push({
        type: "text-line",
        x: shape.x,
        y: shape.y + i * (shape.lineHeight + gap),
        width: Math.round(shape.width * share * 100) / 100,
        height: shape.lineHeight,
      });
    }
  }
  return out;
}

export function blockHeight(lines: number, lineHeight: number, gap?: number): number {
  const g = gap ?? lineHeight * 0.6;
  return lines * lineHeight + (lines - 1) * g;
}
