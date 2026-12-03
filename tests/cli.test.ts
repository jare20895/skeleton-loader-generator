import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { main } from "../src/cli.js";

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  vi.spyOn(process.stdout, "write").mockImplementation((c: string | Uint8Array) => (out.push(String(c)), true));
  vi.spyOn(process.stderr, "write").mockImplementation((c: string | Uint8Array) => (err.push(String(c)), true));
  return { out, err };
}

afterEach(() => vi.restoreAllMocks());

describe("skel-gen", () => {
  it("prints an SVG for a preset", async () => {
    const { out } = capture();
    expect(await main(["--preset", "card", "--width", "300", "--height", "200"])).toBe(0);
    expect(out.join("")).toContain('viewBox="0 0 300 200"');
  });

  it("writes React with --react and a name", async () => {
    const { out } = capture();
    expect(await main(["--preset", "article", "--react", "--name", "ArticleSkeleton"])).toBe(0);
    expect(out.join("")).toContain("export function ArticleSkeleton");
  });

  it("writes to a file with --out", async () => {
    capture();
    const dir = await mkdtemp(join(tmpdir(), "skel-"));
    const file = join(dir, "card.svg");
    expect(await main(["--preset", "card", "--no-animate", "--out", file])).toBe(0);
    expect(await readFile(file, "utf8")).not.toContain("@keyframes");
  });

  it("reads a layout file and applies the flags over it", async () => {
    capture();
    const dir = await mkdtemp(join(tmpdir(), "skel-"));
    const file = join(dir, "layout.json");
    await writeFile(file, JSON.stringify({ width: 80, height: 40, shapes: [{ type: "rect", x: 0, y: 0, width: 80, height: 10 }] }));
    const { out } = capture();
    expect(await main(["--layout", file, "--base", "#123456"])).toBe(0);
    expect(out.join("")).toContain('fill="#123456"');
  });

  it("exits 2 for usage errors and invalid layouts", async () => {
    capture();
    expect(await main([])).toBe(2);
    expect(await main(["--preset", "card", "--layout", "x.json"])).toBe(2);
    expect(await main(["--preset", "nope"])).toBe(2);
    expect(await main(["--preset", "card", "--base", "blue"])).toBe(2);
    expect(await main(["--preset", "card", "--react", "--name", "bad name"])).toBe(2);
    expect(await main(["--bogus"])).toBe(2);
  });

  it("exits 1 with a message when the output file cannot be written", async () => {
    const { err } = capture();
    const dir = await mkdtemp(join(tmpdir(), "skel-"));
    expect(await main(["--preset", "card", "--out", join(dir, "missing", "card.svg")])).toBe(1);
    expect(err.join("")).toContain("skel-gen: cannot write");
  });

  it("rejects a layout file whose text block runs off the canvas, and a malformed shape", async () => {
    const dir = await mkdtemp(join(tmpdir(), "skel-"));
    const file = join(dir, "layout.json");
    await writeFile(file, JSON.stringify({ width: 100, height: 20, shapes: [{ type: "text-block", x: 0, y: 10, width: 100, lines: 5, lineHeight: 10 }] }));
    const { err } = capture();
    expect(await main(["--layout", file])).toBe(2);
    expect(err.join("")).toContain("extends outside the 100x20 viewBox");
    await writeFile(file, JSON.stringify({ width: 100, height: 20, shapes: [null] }));
    expect(await main(["--layout", file])).toBe(2);
    expect(err.join("")).toContain("shape 1: must be an object");
  });

  it("prints help", async () => {
    const { out } = capture();
    expect(await main(["--help"])).toBe(0);
    expect(out.join("")).toContain("usage: skel-gen");
  });
});
