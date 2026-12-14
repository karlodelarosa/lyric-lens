import { beforeEach, describe, expect, it, vi } from "vitest";
const { member, createClient, listAssets } = vi.hoisted(() => ({
  member: vi.fn(),
  createClient: vi.fn(),
  listAssets: vi.fn(),
}));
vi.mock("@backend/infrastructure/api/requireOrgAdmin", () => ({
  requireOrgMember: member,
}));
vi.mock("@backend/infrastructure/supabase/server-client", () => ({
  createSupabaseServerClient: createClient,
}));
vi.mock("@backend/application/assets/listUploadedAssets", () => ({
  listUploadedAssets: listAssets,
}));
import { GET, PATCH } from "../app/api/organizations/[orgId]/assets/route";
const context = { params: Promise.resolve({ orgId: "org-a" }) };
beforeEach(() => {
  vi.resetAllMocks();
});
describe("uploaded assets access", () => {
  it("denies nonmembers before reading storage", async () => {
    member.mockResolvedValue(null);
    const response = await GET(
      new Request("http://localhost/api/organizations/org-a/assets"),
      context,
    );
    expect(response.status).toBe(403);
    expect(createClient).not.toHaveBeenCalled();
    expect(listAssets).not.toHaveBeenCalled();
  });
  it("lists only the authorized organization and prevents cached cross-organization responses", async () => {
    member.mockResolvedValue({ userId: "user-a", role: "member" });
    const from = vi.fn((name) => ({ bucket: name }));
    createClient.mockResolvedValue({
      storage: { from },
      from: () => ({
        select: () => ({ eq: async () => ({ data: [], error: null }) }),
      }),
    });
    listAssets.mockResolvedValue([]);
    const response = await GET(
      new Request("http://localhost/api/organizations/org-a/assets"),
      context,
    );
    expect(response.status).toBe(200);
    expect(member).toHaveBeenCalledWith("org-a");
    expect(listAssets).toHaveBeenCalledWith(
      { bucket: "welcome-slides" },
      "org-a",
    );
    expect(listAssets).toHaveBeenCalledWith(
      { bucket: "org-branding" },
      "org-a",
      true,
    );
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
  it("does not expose internal storage errors", async () => {
    member.mockRejectedValue(new Error("internal database details"));
    const response = await GET(
      new Request("http://localhost/api/organizations/org-a/assets"),
      context,
    );
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("internal database details");
  });
});

describe("asset background tag authorization", () => {
  it("rejects tag changes by nonmembers before touching storage", async () => {
    member.mockResolvedValue(null);
    const response = await PATCH(
      new Request("http://localhost/assets", {
        method: "PATCH",
        body: JSON.stringify({ assetId: "x", isBackground: true }),
      }),
      context,
    );
    expect(response.status).toBe(403);
    expect(createClient).not.toHaveBeenCalled();
  });
  it("rejects invalid tags", async () => {
    member.mockResolvedValue({ userId: "user-a", role: "member" });
    const response = await PATCH(
      new Request("http://localhost/assets", {
        method: "PATCH",
        body: JSON.stringify({ assetId: "x", isBackground: "yes" }),
      }),
      context,
    );
    expect(response.status).toBe(400);
  });
  it("does not tag assets outside the authorized organization", async () => {
    member.mockResolvedValue({ userId: "user-a", role: "member" });
    createClient.mockResolvedValue({ storage: { from: () => ({}) } });
    listAssets.mockResolvedValue([]);
    const response = await PATCH(
      new Request("http://localhost/assets", {
        method: "PATCH",
        body: JSON.stringify({
          assetId: "welcome-slides/other-org/loop.mp4",
          isBackground: true,
        }),
      }),
      context,
    );
    expect(response.status).toBe(404);
  });
  it("persists the tag without moving or uploading the media", async () => {
    member.mockResolvedValue({ userId: "user-a", role: "member" });
    const upsert = vi.fn(async () => ({ error: null }));
    createClient.mockResolvedValue({
      storage: { from: () => ({}) },
      from: () => ({ upsert }),
    });
    listAssets.mockResolvedValue([{ id: "welcome-slides/org-a/loop.mp4" }]);
    const response = await PATCH(
      new Request("http://localhost/assets", {
        method: "PATCH",
        body: JSON.stringify({
          assetId: "welcome-slides/org-a/loop.mp4",
          isBackground: true,
        }),
      }),
      context,
    );
    expect(response.status).toBe(200);
    expect(upsert).toHaveBeenCalledWith(
      {
        organization_id: "org-a",
        asset_id: "welcome-slides/org-a/loop.mp4",
        is_background: true,
      },
      { onConflict: "organization_id,asset_id" },
    );
  });
});

describe("asset tagging migration compatibility", () => {
  it("keeps the existing upload library available before the metadata table is installed", async () => {
    member.mockResolvedValue({ userId: "user-a", role: "member" });
    createClient.mockResolvedValue({
      storage: { from: () => ({}) },
      from: () => ({
        select: () => ({
          eq: async () => ({ data: null, error: { code: "PGRST205" } }),
        }),
      }),
    });
    listAssets.mockResolvedValue([
      {
        id: "background",
        name: "Loop",
        category: "Song backgrounds",
        type: "video",
      },
    ]);
    const response = await GET(new Request("http://localhost/assets"), context);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.tagsAvailable).toBe(false);
    expect(body.assets[0].isBackground).toBe(true);
  });
});
