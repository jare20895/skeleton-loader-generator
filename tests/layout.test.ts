import { describe, expect, it } from "vitest";
import { assertValid, blockHeight, expand, LayoutError, validate, type Layout } from "../src/layout.js";
import { PRESET_NAMES, presets } from "../src/presets.js";

const base: Layout = { width: 100, height: 50, shapes: [{ type: "rect", x: 0, y: 0, width: 100, height: 20 }] };

describe("layout validation", () => {
  it("accepts a simple layout", () => {
    expect(validate(base)).toEqual([]);
  });

  it("reports shapes that leave the viewBox and bad colours together", () => {
    const problems = validate({
      ...base,
      baseColor: "red",
      shapes: [{ type: "rect", x: 90, y: 0, width: 20, height: 10 }, { type: "circle", x: 0, y: 0, width: 0, height: 5 }],
    });
    expect(problems).toContain("baseColor red is not a hex colour");
    expect(problems).toContain("shape 1 (rect): extends outside the 100x50 viewBox");
    expect(problems).toContain("shape 2 (circle): needs a finite x, y and a positive width");
  });

  it("checks that text blocks fit inside the viewBox", () => {
    // 3 lines of 10 with the default gap of 6 are 42 high, so a block starting at y = 10 ends at 52.
    const shape = { type: "text-block" as const, x: 0, y: 10, width: 100, lines: 3, lineHeight: 10 };
    expect(validate({ ...base, shapes: [shape] })).toEqual(["shape 1 (text-block): extends outside the 100x50 viewBox"]);
    expect(validate({ ...base, shapes: [{ ...shape, y: 8 }] })).toEqual([]);
    expect(validate({ ...base, shapes: [{ ...shape, y: 0, width: 101 }] })).toEqual(["shape 1 (text-block): extends outside the 100x50 viewBox"]);
  });

  it("reports malformed shapes and sizes instead of crashing or writing NaN", () => {
    expect(validate({ ...base, shapes: [null as never] })).toEqual(["shape 1: must be an object"]);
    expect(validate(null as never)).toEqual(["layout must be an object"]);
    expect(validate({ ...base, width: Infinity })).toContain("width and height must be positive finite numbers");
    expect(validate({ ...base, shapes: [{ type: "text-block", x: 0, y: 0, width: 50, lines: 2.5, lineHeight: 5 }] })[0]).toMatch(/whole number/);
    expect(validate({ ...base, shapes: [{ type: "text-block", x: 0, y: 0, width: 50, lines: 2, lineHeight: 5, gap: "x" as never }] })[0]).toMatch(/gap/);
    expect(validate({ ...base, shapes: [{ type: "rect", x: 0, y: 0, width: 5, height: 5, rx: -1 }] })[0]).toMatch(/rx/);
    expect(validate({ ...base, label: 5 as never })).toEqual(["label must be a string"]);
  });

  it("throws one error listing every problem", () => {
    expect(() => assertValid({ ...base, width: 0 })).toThrow(LayoutError);
    expect(() => assertValid({ ...base, shapes: [{ type: "blob" } as never] })).toThrow(/unknown type/);
  });
});

describe("text blocks", () => {
  it("expands into lines with the last line shorter and spacing between lines", () => {
    const lines = expand([{ type: "text-block", x: 10, y: 5, width: 200, lines: 3, lineHeight: 10 }]);
    expect(lines.map((l) => [l.y, l.width, l.height])).toEqual([
      [5, 200, 10],
      [21, 184, 10],
      [37, 120, 10],
    ]);
  });

  it("computes the height of a block", () => {
    expect(blockHeight(3, 10)).toBeCloseTo(42);
    expect(blockHeight(1, 10)).toBe(10);
  });
});

describe("presets", () => {
  it.each(PRESET_NAMES)("%s stays inside its own box at several sizes", (name) => {
    for (const [width, height] of [[120, 80], [300, 200], [640, 480], [300, 40], [300, 60], [40, 480], [20, 200], [1200, 30]]) {
      const layout = presets[name]({ width, height });
      expect(layout.width).toBe(width);
      expect(layout.height).toBe(height);
      expect(validate(layout)).toEqual([]);
      expect(expand(layout.shapes).length).toBeGreaterThan(0);
    }
  });

  it("builds the documented shapes for the card preset", () => {
    const shapes = expand(presets.card({ width: 300, height: 200 }).shapes);
    expect(shapes[0]).toMatchObject({ type: "rect", width: 300, height: 120 });
    expect(shapes.filter((s) => s.type === "text-line")).toHaveLength(3);
  });

  it("uses a circle avatar for profile and list", () => {
    expect(presets.profile().shapes[0].type).toBe("circle");
    expect(presets.list().shapes.filter((s) => s.type === "circle")).toHaveLength(5);
  });

  it("applies options, with animation on and responsive off by default", () => {
    const layout = presets.generic({ baseColor: "#111111", responsive: true, animate: false, label: "Saving" });
    expect(layout).toMatchObject({ baseColor: "#111111", responsive: true, animate: false, label: "Saving" });
    expect(presets.generic().animate).toBe(true);
  });
});
