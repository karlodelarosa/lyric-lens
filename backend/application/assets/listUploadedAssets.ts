import type { UploadedAsset } from "../../domain/assets/UploadedAsset";
import { getPresentationMediaType } from "../../domain/setlist/welcomeSlideUpload";

type StorageEntry = {
  id: string | null;
  name: string;
  metadata?: { mimetype?: string; size?: number } | null;
  created_at?: string | null;
};

type StorageBucket = {
  list(
    path: string,
    options: {
      limit: number;
      offset: number;
      sortBy: { column: string; order: string };
    },
  ): Promise<{ data: StorageEntry[] | null; error: unknown }>;
  getPublicUrl(path: string): { data: { publicUrl: string } };
};

export async function listUploadedAssets(
  bucket: StorageBucket,
  organizationId: string,
  branding = false,
): Promise<UploadedAsset[]> {
  // Enumerate only the application's known folders, always inside the authorized organization.
  const scopes = branding
    ? [{ folder: "", category: "Logos" }]
    : [
        { folder: "", category: "Welcome slides" },
        { folder: "songs", category: "Song backgrounds" },
        { folder: "announcements", category: "Announcements" },
        { folder: "flow-welcome", category: "Service flow media" },
      ];
  const groups = await Promise.all(
    scopes.map(async ({ folder, category }) => {
      const prefix = folder ? `${organizationId}/${folder}` : organizationId;
      const assets: UploadedAsset[] = [];
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await bucket.list(prefix, {
          limit: 100,
          offset,
          sortBy: { column: "name", order: "asc" },
        });
        if (error) throw new Error("Could not list uploaded files");
        for (const file of data ?? []) {
          if (!file.id) continue;
          const type = getPresentationMediaType({
            type: file.metadata?.mimetype ?? "",
            name: file.name,
          });
          if (!type) continue;
          const path = `${prefix}/${file.name}`;
          assets.push({
            id: `${branding ? "org-branding" : "welcome-slides"}/${path}`,
            name: file.name,
            url: bucket.getPublicUrl(path).data.publicUrl,
            type,
            category,
            size: file.metadata?.size ?? null,
            createdAt: file.created_at ?? null,
          });
        }
        if (!data || data.length < 100) break;
      }
      return assets;
    }),
  );
  return groups
    .flat()
    .sort(
      (a, b) =>
        (b.createdAt ? Date.parse(b.createdAt) : 0) -
        (a.createdAt ? Date.parse(a.createdAt) : 0),
    );
}
