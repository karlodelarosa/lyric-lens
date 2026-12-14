import { describe, expect, it } from "vitest";
import {
  applyAssetUsage,
  filterPickerAssets,
} from "../backend/domain/assets/assetUsage";
const assets = [
  { id: "song", name: "Loop", type: "video", category: "Song backgrounds" },
  {
    id: "welcome",
    name: "Welcome",
    type: "video",
    category: "Service flow media",
  },
  { id: "image", name: "Art", type: "image", category: "Welcome slides" },
] as const;
describe("background asset designation", () => {
  it("recognizes existing song backgrounds and allows explicit additions and removals", () => {
    const result = applyAssetUsage(
      [...assets],
      [
        { asset_id: "song", is_background: false },
        { asset_id: "welcome", is_background: true },
      ],
    );
    expect(result.map((a) => a.isBackground)).toEqual([false, true, false]);
    expect(applyAssetUsage([...assets], []).map((a) => a.isBackground)).toEqual(
      [true, false, false],
    );
  });
  it("filters song pickers to designated background videos while leaving other pickers unrestricted", () => {
    const marked = applyAssetUsage(
      [...assets],
      [{ asset_id: "image", is_background: true }],
    );
    expect(
      filterPickerAssets(marked, { backgroundsOnly: true, type: "video" }).map(
        (a) => a.id,
      ),
    ).toEqual(["song"]);
    expect(filterPickerAssets(marked, {})).toHaveLength(3);
    expect(
      filterPickerAssets(marked, { backgroundsOnly: true, search: "art" }).map(
        (a) => a.id,
      ),
    ).toEqual(["image"]);
  });
});
