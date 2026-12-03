import { blockHeight, type Layout, type Shape } from "./layout.js";

export interface PresetOptions {
  width?: number;
  height?: number;
  baseColor?: string;
  highlightColor?: string;
  animate?: boolean;
  responsive?: boolean;
  label?: string;
}

type Builder = (w: number, h: number) => Shape[];

const DEFAULTS = { width: 300, height: 200 };

function make(build: Builder, options: PresetOptions = {}): Layout {
  const width = options.width ?? DEFAULTS.width;
  const height = options.height ?? DEFAULTS.height;
  return {
    width,
    height,
    shapes: build(width, height),
    baseColor: options.baseColor,
    highlightColor: options.highlightColor,
    animate: options.animate ?? true,
    responsive: options.responsive ?? false,
    label: options.label,
  };
}

const line = (h: number) => Math.max(8, Math.round(h * 0.05));

/** Shrink a line height, if needed, so that a block of `lines` lines fits in `available` units of height. */
const fit = (lineHeight: number, lines: number, available: number) =>
  blockHeight(lines, lineHeight) <= available ? lineHeight : available / blockHeight(lines, 1);

export const presets = {
  /** An image over three lines of text. */
  card: (options?: PresetOptions): Layout =>
    make((w, h) => [
      { type: "rect", x: 0, y: 0, width: w, height: h * 0.6, rx: 8 },
      { type: "text-block", x: 0, y: h * 0.66, width: w, lines: 3, lineHeight: fit(line(h), 3, h * 0.34) },
    ], options),

  /** Five cells across one row. */
  "table-row": (options?: PresetOptions): Layout =>
    make((w, h) => {
      const gap = w * 0.02;
      const cell = (w - 4 * gap) / 5;
      return Array.from({ length: 5 }, (_, i) => ({
        type: "rect" as const,
        x: i * (cell + gap),
        y: h * 0.25,
        width: cell,
        height: h * 0.5,
        rx: 4,
      }));
    }, options),

  /** A round avatar with two lines beside it. */
  profile: (options?: PresetOptions): Layout =>
    make((w, h) => {
      const size = Math.min(h, w * 0.3);
      const gap = size * 0.25;
      return [
        { type: "circle", x: 0, y: (h - size) / 2, width: size, height: size },
        { type: "text-block", x: size + gap, y: h * 0.3, width: w - size - gap, lines: 2, lineHeight: fit(line(h) * 1.4, 2, h * 0.7) },
      ];
    }, options),

  /** A title, a subtitle, and six lines of body text of varied length. */
  article: (options?: PresetOptions): Layout =>
    make((w, h) => [
      { type: "text-line", x: 0, y: 0, width: w * 0.7, height: Math.min(line(h) * 1.6, h * 0.1) },
      { type: "text-line", x: 0, y: h * 0.12, width: w * 0.5, height: Math.min(line(h), h * 0.1) },
      { type: "text-block", x: 0, y: h * 0.25, width: w, lines: 6, lineHeight: fit(line(h), 6, h * 0.75) },
    ], options),

  /** Four labelled inputs and a button. */
  form: (options?: PresetOptions): Layout =>
    make((w, h) => {
      const shapes: Shape[] = [];
      for (let i = 0; i < 4; i++) {
        const y = i * h * 0.2;
        shapes.push({ type: "rect", x: 0, y, width: w * 0.3, height: h * 0.05, rx: 2 });
        shapes.push({ type: "rect", x: 0, y: y + h * 0.06, width: w, height: h * 0.09, rx: 4 });
      }
      shapes.push({ type: "rect", x: 0, y: h * 0.82, width: w * 0.3, height: h * 0.1, rx: 4 });
      return shapes;
    }, options),

  /** Five rows, each with an avatar and two lines. */
  list: (options?: PresetOptions): Layout =>
    make((w, h) => {
      const rowH = h / 5;
      const shapes: Shape[] = [];
      for (let i = 0; i < 5; i++) {
        const y = i * rowH;
        const size = Math.min(rowH * 0.7, w * 0.3);
        const gap = size * 0.3;
        shapes.push({ type: "circle", x: 0, y: y + rowH * 0.15, width: size, height: size });
        shapes.push({ type: "text-block", x: size + gap, y: y + rowH * 0.2, width: w - size - gap, lines: 2, lineHeight: rowH * 0.2 });
      }
      return shapes;
    }, options),

  /** A block and two lines. Use it when no other preset fits. */
  generic: (options?: PresetOptions): Layout =>
    make((w, h) => [
      { type: "rect", x: 0, y: 0, width: w, height: h * 0.4, rx: 6 },
      { type: "text-block", x: 0, y: h * 0.5, width: w, lines: 2, lineHeight: fit(line(h) * 1.2, 2, h * 0.5) },
    ], options),
};

export type PresetName = keyof typeof presets;
export const PRESET_NAMES = Object.keys(presets) as PresetName[];
