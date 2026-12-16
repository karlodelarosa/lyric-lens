import { readFileSync } from "node:fs";
import { transform } from "lightningcss";
import { describe, expect, it } from "vitest";

// Run the production CSS optimizer: it merges `translate: none` into
// `transform`, which leaves Tailwind's separate translate utility active.
describe("mobile lyrics dialog production positioning", () => {
  it("neutralizes desktop centering even after CSS optimization", () => {
    const css = readFileSync("src/styles/theme.css");
    const optimized = transform({
      filename: "theme.css",
      code: css,
      minify: true,
    }).code.toString();
    const dialogRule = optimized.match(
      /\.mobile-lyrics-dialog\{([^}]+)\}/,
    )?.[1];
    expect(dialogRule).toBeDefined();
    expect(dialogRule).toMatch(/--tw-translate-x:0(?:px)?;/);
    expect(dialogRule).toMatch(/--tw-translate-y:0(?:px)?;/);
    expect(dialogRule).toContain("left:0");
    expect(dialogRule).toContain("width:100%");
    expect(dialogRule).toContain("height:var(--app-viewport-height,100dvh)");
  });
});
