import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const BUCKET_NAME = "recus";
const MAX_SIZE_BYTES = 6 * 1024 * 1024; // 6 Mo

export async function POST(request: NextRequest) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || !["ADMIN", "ELEVEUR"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Accès refusé. Connectez-vous en tant qu'Éleveur ou Admin." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier image reçu." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Le fichier doit être une image (JPG, PNG, WEBP...)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "L'image dépasse la limite autorisée de 6 Mo." },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();
    const serverClient = await createClient();
    const storageClient = adminClient || serverClient;

    if (!storageClient) {
      return NextResponse.json(
        { error: "Client Supabase Storage non configuré." },
        { status: 503 }
      );
    }

    // Créer automatiquement le bucket public "recus" si la clé service_role est disponible
    if (adminClient) {
      const { data: buckets } = await adminClient.storage.listBuckets();
      const exists = buckets?.some((b) => b.name === BUCKET_NAME);
      if (!exists) {
        await adminClient.storage.createBucket(BUCKET_NAME, {
          public: true,
          allowedMimeTypes: ["image/*"],
          fileSizeLimit: MAX_SIZE_BYTES,
        });
      }
    }

    const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
    const filePath = `depenses/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await storageClient.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase Storage upload error:", uploadError);
      return NextResponse.json(
        {
          error: `Échec de l'envoi vers Supabase Storage (${uploadError.message}). Vérifiez que le bucket public "${BUCKET_NAME}" existe.`,
        },
        { status: 500 }
      );
    }

    const {
      data: { publicUrl },
    } = storageClient.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return NextResponse.json({ url: publicUrl, path: filePath }, { status: 201 });
  } catch (error) {
    console.error("POST /api/upload-recu error:", error);
    return NextResponse.json(
      { error: "Erreur lors du téléversement du reçu." },
      { status: 500 }
    );
  }
}
