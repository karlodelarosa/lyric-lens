import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { getClaims } = vi.hoisted(() => ({ getClaims: vi.fn() }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getClaims } }),
}));
import { middleware } from "../middleware";
const request = (path: string) => new NextRequest(`https://app.test${path}`);
beforeEach(() => getClaims.mockResolvedValue({ data: { claims: null } }));
describe("login redirect destinations", () => {
  it("preserves a protected editor URL and its query before login", async () => {
    const result = await middleware(request("/songs/song-a/edit?from=library"));
    const destination = new URL(result.headers.get("location")!);
    expect(destination.pathname).toBe("/login");
    expect(destination.searchParams.get("next")).toBe(
      "/songs/song-a/edit?from=library",
    );
  });
  it("leaves the default home request device-aware", async () => {
    const result = await middleware(request("/"));
    expect(
      new URL(result.headers.get("location")!).searchParams.has("next"),
    ).toBe(false);
  });
  it("preserves an explicit home URL with query parameters", async () => {
    const result = await middleware(request("/?tab=recent"));
    const destination = new URL(result.headers.get("location")!);
    expect(destination.searchParams.get("next")).toBe("/?tab=recent");
  });
  it("restores explicit URLs for an authenticated login visit", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-a" } } });
    const result = await middleware(
      request("/login?next=%2Fsongs%2Fsong-a%2Fedit"),
    );
    expect(result.headers.get("location")).toBe(
      "https://app.test/songs/song-a/edit",
    );
  });
  it("uses device-aware landing for default or unsafe destinations", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-a" } } });
    for (const path of ["/login", "/login?next=https%3A%2F%2Fevil.test"]) {
      const result = await middleware(request(path));
      expect(result.headers.get("location")).toBe(
        "https://app.test/?postLogin=1",
      );
    }
  });
  it("leaves authenticated direct page requests in place", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-a" } } });
    for (const path of [
      "/",
      "/songs",
      "/songs/song-a/edit",
      "/service-flows",
    ]) {
      const result = await middleware(request(path));
      expect(result.headers.get("location")).toBeNull();
    }
  });
});
