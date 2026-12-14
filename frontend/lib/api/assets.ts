import { apiGet, apiPatch } from "./client";
import type { UploadedAsset } from "@backend/domain/assets/UploadedAsset";
export type { UploadedAsset };

export function getUploadedAssets(organizationId: string) {
  return apiGet<{ assets: UploadedAsset[]; tagsAvailable?: boolean }>(
    `/api/organizations/${organizationId}/assets`,
  );
}

export function setAssetBackgroundTag(
  organizationId: string,
  assetId: string,
  isBackground: boolean,
) {
  return apiPatch<{ isBackground: boolean }>(
    `/api/organizations/${organizationId}/assets`,
    { assetId, isBackground },
  );
}
