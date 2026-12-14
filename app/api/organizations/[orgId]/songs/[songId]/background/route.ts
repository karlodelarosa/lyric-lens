import { NextResponse } from "next/server";
import { requireOrgMember } from "@backend/infrastructure/api/requireOrgAdmin";
import { createSupabaseServerClient } from "@backend/infrastructure/supabase/server-client";
/** Update only the default; section IDs and lyrics must remain stable during live operation. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ orgId: string; songId: string }> },
) {
  try {
    const { orgId, songId } = await context.params;
    if (!(await requireOrgMember(orgId)))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await request.json().catch(() => null);
    if (!body || typeof body.url !== "string" || body.url.length > 4096)
      return NextResponse.json(
        { error: "Invalid background URL" },
        { status: 400 },
      );
    let url: URL;
    try {
      url = new URL(body.url);
    } catch {
      return NextResponse.json(
        { error: "Invalid background URL" },
        { status: 400 },
      );
    }
    if (!["http:", "https:"].includes(url.protocol))
      return NextResponse.json(
        { error: "Use an HTTP or HTTPS background URL" },
        { status: 400 },
      );
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("songs")
      .update({ background_video_url: body.url })
      .eq("organization_id", orgId)
      .eq("id", songId)
      .is("deleted_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data)
      return NextResponse.json({ error: "Song not found" }, { status: 404 });
    return NextResponse.json({ backgroundVideoUrl: body.url });
  } catch {
    return NextResponse.json(
      { error: "Could not save song background" },
      { status: 500 },
    );
  }
}
