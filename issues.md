# Issues

- [ ] The shimmer and the reduced-motion override were checked once in Chromium (see `validation.md`). That check is not part of the test suite, and other browsers were not tried.
- [ ] `--responsive` relies on the viewBox to set height, so a very wide container gives a very tall skeleton (1200 px wide is 800 px high for a 3:2 layout). Constrain the container if that is too tall.
- [ ] The shimmer always takes 1.5 s to sweep across, whatever the layout width, so the band moves faster across a wide layout than a narrow one. The duration is not configurable.
- [ ] Only JSON layouts are read by the CLI. The plan asked for YAML; it is not supported in v0.1.0.
- [ ] The plan asked for a web demo page with the seven presets side by side. No demo page was built.
- [ ] The CLI uses `node:util` `parseArgs` instead of Commander.js, so the package has no dependencies. Help text and error messages are therefore hand-written.
