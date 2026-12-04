import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadImageToBucket } from "@/lib/supabase/storage";

const BUCKET_NAME = "produits";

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
    const rawProduitId = formData.get("produitId");
    const produitId = Number(rawProduitId);

    if (!Number.isInteger(produitId) || produitId <= 0) {
      return NextResponse.json(
        { error: "Identifiant de produit invalide." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier image reçu." },
        { status: 400 }
      );
    }

    const existingProduit = await prisma.produit.findUnique({
      where: { id: produitId },
    });

    if (!existingProduit) {
      return NextResponse.json(
        { error: "Produit introuvable." },
        { status: 404 }
      );
    }

    const result = await uploadImageToBucket({
      file,
      bucketName: BUCKET_NAME,
      folder: "catalogue",
      prefix: `produit-${produitId}`,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const produit = await prisma.produit.update({
      where: { id: produitId },
      data: { imageUrl: result.url },
    });

    return NextResponse.json(
      { success: true, url: result.url, path: result.path, produit },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/upload-image error:", error);
    return NextResponse.json(
      { error: "Erreur lors du téléversement de l'image produit." },
      { status: 500 }
    );
  }
}
