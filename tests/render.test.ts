import ts from "typescript";
import { describe, expect, it } from "vitest";
import { generateReactComponent, generateSvgString } from "../src/render.js";
import { presets } from "../src/presets.js";

describe("SVG output", () => {
  const svg = generateSvgString(presets.card({ width: 300, height: 200 }));

  it("has a viewBox, a role, and the accessible label", () => {
    expect(svg).toContain('viewBox="0 0 300 200"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Loading"');
  });

  it("shimmers with CSS, clipped to the shapes, and stops under reduced motion", () => {
    expect(svg).toContain("@keyframes skel-shimmer-");
    expect(svg).toContain("@media (prefers-reduced-motion: reduce)");
    expect(svg).toMatch(/clip-path="url\(#skel-clip-[0-9a-z]+\)"/);
  });

  it("has no animation when animate is false", () => {
    const still = generateSvgString(presets.card({ animate: false }));
    expect(still).not.toContain("@keyframes");
    expect(still).not.toContain("clipPath");
    expect(still).toContain("<g fill=\"#e5e7eb\">");
  });

  it("is deterministic for the same layout", () => {
    expect(generateSvgString(presets.card())).toBe(generateSvgString(presets.card()));
  });

  it("uses the colours and responsive class it is given", () => {
    const out = generateSvgString(presets.generic({ baseColor: "#222222", highlightColor: "#eeeeee", responsive: true }));
    expect(out).toContain('fill="#222222"');
    expect(out).toContain('stop-color="#eeeeee"');
    expect(out).toContain('class="skel-root"');
    expect(out).toContain('width="100%"');
  });

  it("escapes the label", () => {
    expect(generateSvgString(presets.generic({ label: 'a "<b>" & c' }))).toContain('aria-label="a &quot;&lt;b&gt;&quot; &amp; c"');
  });

  it("writes circles from their bounding boxes", () => {
    const out = generateSvgString({ width: 100, height: 100, animate: false, shapes: [{ type: "circle", x: 10, y: 10, width: 40, height: 20 }] });
    expect(out).toContain('<circle cx="30" cy="20" r="10"/>');
  });
});

describe("React output", () => {
  it("exports a named component whose props take a className", () => {
    const tsx = generateReactComponent(presets.article(), { name: "ArticleSkeleton" });
    expect(tsx).toContain("export function ArticleSkeleton(props: ArticleSkeletonProps)");
    expect(tsx).toContain("className={props.className}");
    expect(tsx).toContain("<style>{");
    expect(tsx).toContain("clipPath");
  });

  it("merges the responsive class with the consumer's className", () => {
    const tsx = generateReactComponent(presets.generic({ responsive: true }));
    expect(tsx).toContain('className={["skel-root", props.className].filter(Boolean).join(" ")}');
  });

  it("writes JSX attribute names", () => {
    const tsx = generateReactComponent(presets.card());
    expect(tsx).toContain("stopColor=");
    expect(tsx).toContain("stopOpacity=");
    expect(tsx).not.toMatch(/ stop-color=/);
    expect(tsx).not.toMatch(/ class=/);
  });

  it("writes any label as a safe JSX value, never as code", () => {
    const labels = ["{alert(1)}", 'say "hi"', "back\\slash", "a &amp; b", "<b>", "two\nlines"];
    for (const label of labels) {
      const tsx = generateReactComponent(presets.generic({ label }));
      // Compile the TSX to JS and read back the aria-label the component would receive.
      const js = ts.transpileModule(tsx, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } });
      expect(js.diagnostics ?? []).toEqual([]);
      const props: Record<string, unknown>[] = [];
      const React = { createElement: (tag: string, p: Record<string, unknown> | null) => (tag === "svg" && props.push(p ?? {}), null) };
      const exports: Record<string, (p: object) => unknown> = {};
      new Function("exports", "React", js.outputText)(exports, React);
      exports.SkeletonLoader({});
      expect(props[0]["aria-label"]).toBe(label);
    }
  });

  it("refuses a component name that is not PascalCase", () => {
    expect(() => generateReactComponent(presets.card(), { name: "not valid" })).toThrow(/PascalCase/);
  });
});
