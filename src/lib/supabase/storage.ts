import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const DEFAULT_MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 Mo

export interface UploadImageParams {
  file: File;
  bucketName: string;
  folder: string;
  prefix?: string;
  maxSizeBytes?: number;
}

export type UploadImageResult =
  | { ok: true; url: string; path: string }
  | { ok: false; status: number; error: string };

/**
 * Valide une image, garantit l'existence du bucket public si la clé service_role
 * est configurée, puis téléverse le fichier vers Supabase Storage.
 */
export async function uploadImageToBucket({
  file,
  bucketName,
  folder,
  prefix,
  maxSizeBytes = DEFAULT_MAX_IMAGE_BYTES,
}: UploadImageParams): Promise<UploadImageResult> {
  if (!file.type.startsWith("image/")) {
    return {
      ok: false,
      status: 400,
      error: "Le fichier doit être une image (JPG, PNG, WEBP...).",
    };
  }

  if (file.size > maxSizeBytes) {
    const maxMo = Math.round(maxSizeBytes / (1024 * 1024));
    return {
      ok: false,
      status: 400,
      error: `L'image dépasse la limite autorisée de ${maxMo} Mo.`,
    };
  }

  const adminClient = createAdminClient();
  const serverClient = await createClient();
  const storageClient = adminClient || serverClient;

  if (!storageClient) {
    return {
      ok: false,
      status: 503,
      error: "Client Supabase Storage non configuré.",
    };
  }

  if (adminClient) {
    const { data: buckets } = await adminClient.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === bucketName);
    if (!exists) {
      await adminClient.storage.createBucket(bucketName, {
        public: true,
        allowedMimeTypes: ["image/*"],
        fileSizeLimit: maxSizeBytes,
      });
    }
  }

  const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const fileNamePrefix = prefix ? `${prefix}-` : "";
  const filePath = `${folder}/${fileNamePrefix}${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await storageClient.storage
    .from(bucketName)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    console.error(`Supabase Storage upload error (${bucketName}):`, uploadError);
    return {
      ok: false,
      status: 500,
      error: `Échec de l'envoi vers Supabase Storage (${uploadError.message}). Vérifiez que le bucket public "${bucketName}" existe.`,
    };
  }

  const {
    data: { publicUrl },
  } = storageClient.storage.from(bucketName).getPublicUrl(filePath);

  return { ok: true, url: publicUrl, path: filePath };
}
