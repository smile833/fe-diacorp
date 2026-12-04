import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { uploadImageToBucket } from "@/lib/supabase/storage";

const BUCKET_NAME = "recus";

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

    const result = await uploadImageToBucket({
      file,
      bucketName: BUCKET_NAME,
      folder: "depenses",
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { url: result.url, path: result.path },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/upload-recu error:", error);
    return NextResponse.json(
      { error: "Erreur lors du téléversement du reçu." },
      { status: 500 }
    );
  }
}
