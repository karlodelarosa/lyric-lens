import { applyAssetUsage } from "@backend/domain/assets/assetUsage";
import { NextResponse } from "next/server";
import { requireOrgMember } from "@backend/infrastructure/api/requireOrgAdmin";
import { createSupabaseServerClient } from "@backend/infrastructure/supabase/server-client";
import { listUploadedAssets } from "@backend/application/assets/listUploadedAssets";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orgId: string }> },
) {
  try {
    const { orgId } = await context.params;
    if (!(await requireOrgMember(orgId)))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const client = await createSupabaseServerClient();
    const [media, logos] = await Promise.all([
      listUploadedAssets(client.storage.from("welcome-slides"), orgId),
      listUploadedAssets(client.storage.from("org-branding"), orgId, true),
    ]);
    const { data: usage, error: usageError } = await client
      .from("asset_usage")
      .select("asset_id,is_background")
      .eq("organization_id", orgId);
    const tagsAvailable = !usageError;
    if (usageError && !["42P01", "PGRST205"].includes(usageError.code))
      throw usageError;
    const assets = applyAssetUsage([...media, ...logos], usage ?? []).sort(
      (a, b) =>
        (b.createdAt ? Date.parse(b.createdAt) : 0) -
        (a.createdAt ? Date.parse(a.createdAt) : 0),
    );
    return NextResponse.json(
      { assets, tagsAvailable },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load uploaded files. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orgId: string }> },
) {
  try {
    const { orgId } = await context.params;
    if (!(await requireOrgMember(orgId)))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await request.json().catch(() => null);
    if (
      !body ||
      typeof body.assetId !== "string" ||
      typeof body.isBackground !== "boolean" ||
      body.assetId.length > 1024
    )
      return NextResponse.json({ error: "Invalid asset tag" }, { status: 400 });
    const client = await createSupabaseServerClient();
    const [media, logos] = await Promise.all([
      listUploadedAssets(client.storage.from("welcome-slides"), orgId),
      listUploadedAssets(client.storage.from("org-branding"), orgId, true),
    ]);
    if (![...media, ...logos].some((asset) => asset.id === body.assetId))
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    const { error } = await client
      .from("asset_usage")
      .upsert(
        {
          organization_id: orgId,
          asset_id: body.assetId,
          is_background: body.isBackground,
        },
        { onConflict: "organization_id,asset_id" },
      );
    if (error)
      return NextResponse.json(
        {
          error: ["42P01", "PGRST205"].includes(error.code)
            ? "Background tagging needs the asset_background_tags database migration."
            : "Could not save the background tag. Please try again.",
        },
        { status: 500 },
      );
    return NextResponse.json({ isBackground: body.isBackground });
  } catch {
    return NextResponse.json(
      { error: "Could not save the background tag. Please try again." },
      { status: 500 },
    );
  }
}
