import { supabase } from "../integrations/supabase/client";
import { istMonth } from "./ist-date";

const BUCKET = "vehicle-files";
const MAX_SIDE = 1600; // px: plenty to read an odometer, keeps files small
const JPEG_QUALITY = 0.75;

/** Shrinks a camera photo to a JPEG of at most 1600px on its longest side. */
export async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This phone could not prepare the photo.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  if (!blob) throw new Error("This phone could not prepare the photo.");
  return blob;
}

/** Storage path rule (enforced by the bucket policy): <user id>/<yyyy-mm>/<random>.jpg */
export function buildPhotoPath(userId: string, now: Date = new Date()): string {
  return `${userId}/${istMonth(now)}/${crypto.randomUUID()}.jpg`;
}

/** Compresses and uploads a photo into the private bucket. Returns its storage path. */
export async function uploadPhoto(userId: string, file: File): Promise<string> {
  const blob = await compressPhoto(file);
  const path = buildPhotoPath(userId);
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

/** Short-lived link for showing a private photo on screen. */
export async function photoUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}
