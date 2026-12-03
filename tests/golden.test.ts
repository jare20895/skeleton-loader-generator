import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateReactComponent, generateSvgString } from "../src/render.js";
import { presets } from "../src/presets.js";

describe("committed examples", () => {
  it("card.svg is the output of the card preset", async () => {
    const expected = await readFile(resolve("examples/card.svg"), "utf8");
    expect(generateSvgString(presets.card({ width: 300, height: 200 }))).toBe(expected);
  });

  it("ArticleSkeleton.tsx is the output of the article preset", async () => {
    const expected = await readFile(resolve("examples/ArticleSkeleton.tsx"), "utf8");
    expect(generateReactComponent(presets.article(), { name: "ArticleSkeleton" })).toBe(expected);
  });
});
