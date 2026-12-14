import { describe, expect, it, vi } from "vitest";
import { listUploadedAssets } from "../backend/application/assets/listUploadedAssets";

function storageMock() {
  const list = vi.fn<Parameters<typeof listUploadedAssets>[0]["list"]>(
    async (path, options) => {
      if (path === "org-a" && options.offset === 0)
        return {
          data: [
            {
              id: "file-1",
              name: "welcome.png",
              metadata: { mimetype: "image/png", size: 1024 },
              created_at: "2026-12-01",
            },
            { id: null, name: "songs", metadata: null },
          ],
          error: null,
        };
      if (path === "org-a/songs")
        return {
          data: [
            {
              id: "file-2",
              name: "background.mp4",
              metadata: { mimetype: "video/mp4", size: 2048 },
              created_at: "2026-12-12",
            },
          ],
          error: null,
        };
      return { data: [], error: null };
    },
  );
  return {
    list,
    getPublicUrl: (path: string) => ({
      data: { publicUrl: `https://example.com/${path}` },
    }),
  };
}

describe("uploaded assets", () => {
  it("lists existing media in each organization upload scope and ignores folder entries", async () => {
    const bucket = storageMock();
    const assets = await listUploadedAssets(bucket, "org-a");
    expect(assets.map((asset) => asset.name)).toEqual([
      "background.mp4",
      "welcome.png",
    ]);
    expect(assets[0]).toMatchObject({
      type: "video",
      category: "Song backgrounds",
      url: "https://example.com/org-a/songs/background.mp4",
    });
    expect(
      bucket.list.mock.calls.every(
        ([path]) => path === "org-a" || path.startsWith("org-a/"),
      ),
    ).toBe(true);
  });
  it("continues fetching when storage returns a full page", async () => {
    const bucket = storageMock();
    const fullPage = Array.from({ length: 100 }, (_, i) => ({
      id: `f-${i}`,
      name: `${i}.png`,
      metadata: { mimetype: "image/png" },
    }));
    bucket.list.mockImplementation(async (path, options) => ({
      data: path === "org-a" && options.offset === 0 ? fullPage : [],
      error: null,
    }));
    expect(await listUploadedAssets(bucket, "org-a")).toHaveLength(100);
    expect(bucket.list).toHaveBeenCalledWith(
      "org-a",
      expect.objectContaining({ offset: 100 }),
    );
  });
  it("surfaces storage errors rather than claiming the library is empty", async () => {
    const bucket = storageMock();
    bucket.list.mockResolvedValue({
      data: null,
      error: { message: "Storage unavailable" },
    });
    await expect(listUploadedAssets(bucket, "org-a")).rejects.toThrow(
      "Could not list uploaded files",
    );
  });
});
