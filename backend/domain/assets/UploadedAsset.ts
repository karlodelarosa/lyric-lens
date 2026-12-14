export type UploadedAsset = {
  id: string;
  name: string;
  url: string;
  type: "image" | "video";
  category: string;
  isBackground?: boolean;
  size: number | null;
  createdAt: string | null;
};
