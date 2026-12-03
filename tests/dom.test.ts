/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";
import { generateSvgElement, generateSvgString } from "../src/render.js";
import { PRESET_NAMES, presets } from "../src/presets.js";

// A parser error in SVG/XML shows up as a <parsererror> element, so this checks well-formedness for every preset.
describe("well-formed SVG", () => {
  it.each(PRESET_NAMES)("%s parses as XML with no parser error", (name) => {
    for (const options of [{}, { responsive: true, animate: false }, { label: "a & b <c>" }]) {
      const svg = generateSvgString(presets[name](options));
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      expect(doc.getElementsByTagName("parsererror").length).toBe(0);
      expect(doc.documentElement.tagName).toBe("svg");
    }
  });

  it("produces an SVG element for DOM use", () => {
    const el = generateSvgElement(presets.card());
    expect(el.tagName).toBe("svg");
    expect(el.getAttribute("viewBox")).toBe("0 0 300 200");
  });
});
