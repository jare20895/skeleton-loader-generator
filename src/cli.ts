import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { assertValid, type Layout } from "./layout.js";
import { PRESET_NAMES, presets, type PresetName } from "./presets.js";
import { generateReactComponent, generateSvgString } from "./render.js";

const USAGE = `usage: skel-gen (--preset NAME | --layout FILE.json) [options]

Presets: ${PRESET_NAMES.join(", ")}

Options:
  --width N            viewBox width (default 300)
  --height N           viewBox height (default 200)
  --base COLOUR        base colour, hex (default #e5e7eb)
  --highlight COLOUR   shimmer colour, hex (default #f9fafb)
  --no-animate         static skeleton, no shimmer
  --responsive         scale to the container width
  --label TEXT         accessible label (default "Loading")
  --react              write a React component (TSX) instead of SVG
  --name NAME          React component name (default SkeletonLoader)
  --out FILE           write to a file instead of stdout
  -h, --help           show this help

Exit codes: 0 written, 1 output file could not be written, 2 usage or invalid layout.`;

export async function main(argv: string[]): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: false,
      options: {
        preset: { type: "string" },
        layout: { type: "string" },
        width: { type: "string" },
        height: { type: "string" },
        base: { type: "string" },
        highlight: { type: "string" },
        "no-animate": { type: "boolean" },
        responsive: { type: "boolean" },
        label: { type: "string" },
        react: { type: "boolean" },
        name: { type: "string" },
        out: { type: "string" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (exc) {
    process.stderr.write(`skel-gen: ${(exc as Error).message}\n${USAGE}\n`);
    return 2;
  }
  const { values } = parsed;
  if (values.help) {
    process.stdout.write(USAGE + "\n");
    return 0;
  }
  if (Boolean(values.preset) === Boolean(values.layout)) {
    process.stderr.write(`skel-gen: give exactly one of --preset or --layout\n${USAGE}\n`);
    return 2;
  }
  let layout: Layout;
  try {
    const options = {
      width: values.width === undefined ? undefined : Number(values.width),
      height: values.height === undefined ? undefined : Number(values.height),
      baseColor: values.base,
      highlightColor: values.highlight,
      animate: values["no-animate"] ? false : undefined,
      responsive: values.responsive,
      label: values.label,
    };
    if (values.preset) {
      if (!PRESET_NAMES.includes(values.preset as PresetName)) throw new Error(`unknown preset ${values.preset}`);
      layout = presets[values.preset as PresetName](options);
    } else {
      layout = JSON.parse(await readFile(values.layout!, "utf8")) as Layout;
      Object.assign(layout, Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined)));
    }
    assertValid(layout);
  } catch (exc) {
    process.stderr.write(`skel-gen: ${(exc as Error).message}\n`);
    return 2;
  }
  let text: string;
  try {
    text = values.react ? generateReactComponent(layout, { name: values.name }) : generateSvgString(layout);
  } catch (exc) {
    process.stderr.write(`skel-gen: ${(exc as Error).message}\n`);
    return 2;
  }
  if (values.out) {
    try {
      await writeFile(values.out, text, "utf8");
    } catch (exc) {
      process.stderr.write(`skel-gen: cannot write ${values.out}: ${(exc as Error).message}\n`);
      return 1;
    }
  } else process.stdout.write(text);
  return 0;
}
