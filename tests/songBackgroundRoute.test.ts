import { beforeEach, describe, it, expect, vi } from "vitest";
const { member, createClient } = vi.hoisted(() => ({
  member: vi.fn(),
  createClient: vi.fn(),
}));
vi.mock("@backend/infrastructure/api/requireOrgAdmin", () => ({
  requireOrgMember: member,
}));
vi.mock("@backend/infrastructure/supabase/server-client", () => ({
  createSupabaseServerClient: createClient,
}));
import { PATCH } from "../app/api/organizations/[orgId]/songs/[songId]/background/route";
const context = {
  params: Promise.resolve({ orgId: "org-a", songId: "song-a" }),
};
const request = (url: string) =>
  new Request("http://localhost/background", {
    method: "PATCH",
    body: JSON.stringify({ url }),
  });
beforeEach(() => vi.resetAllMocks());
describe("live background default save", () => {
  it("denies nonmembers", async () => {
    member.mockResolvedValue(null);
    expect(
      (await PATCH(request("https://cdn.test/loop.mp4"), context)).status,
    ).toBe(403);
    expect(createClient).not.toHaveBeenCalled();
  });
  it("rejects non-web background URLs", async () => {
    member.mockResolvedValue({ userId: "u" });
    expect((await PATCH(request("javascript:alert(1)"), context)).status).toBe(
      400,
    );
    expect(createClient).not.toHaveBeenCalled();
  });
  it("updates only the authorized song background, leaving sections and lyrics untouched", async () => {
    member.mockResolvedValue({ userId: "u" });
    const chain: any = {
      update: vi.fn(() => chain),
      eq: vi.fn(() => chain),
      is: vi.fn(() => chain),
      select: vi.fn(() => chain),
      maybeSingle: vi.fn(async () => ({ data: { id: "song-a" }, error: null })),
    };
    const from = vi.fn(() => chain);
    createClient.mockResolvedValue({ from });
    expect(
      (await PATCH(request("https://cdn.test/loop.mp4"), context)).status,
    ).toBe(200);
    expect(from).toHaveBeenCalledExactlyOnceWith("songs");
    expect(chain.update).toHaveBeenCalledWith({
      background_video_url: "https://cdn.test/loop.mp4",
    });
    expect(chain.eq).toHaveBeenCalledWith("organization_id", "org-a");
    expect(chain.eq).toHaveBeenCalledWith("id", "song-a");
    expect(chain.is).toHaveBeenCalledWith("deleted_at", null);
  });
});
