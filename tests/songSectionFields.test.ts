import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SongSectionFields } from "../src/app/components/songs/SongSectionFields";
import { createEmptyMobileSongSection } from "../src/app/lib/mobileSongUtils";

const section = {
  ...createEmptyMobileSongSection("verse"),
  lyrics: "First line\nSecond line",
};
describe("section lyrics editing", () => {
  it("offers a focused editor with the current lyrics on mobile", () => {
    const html = renderToStaticMarkup(
      createElement(SongSectionFields, {
        section,
        compact: true,
        onChange: () => {},
      }),
    );
    expect(html).toContain('aria-label="Edit lyrics for Verse 1"');
    expect(html).toContain("First line\nSecond line");
    expect(html).not.toContain("<textarea");
  });
  it("keeps desktop lyrics editable inline", () => {
    const html = renderToStaticMarkup(
      createElement(SongSectionFields, { section, onChange: () => {} }),
    );
    expect(html).toContain("<textarea");
    expect(html).toContain("First line\nSecond line");
    expect(html).not.toContain('aria-label="Edit lyrics for');
  });
});
