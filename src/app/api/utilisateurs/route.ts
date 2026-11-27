import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

const VALID_ROLES = new Set(["CLIENT", "ELEVEUR", "ADMIN"]);

export async function GET() {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || profile.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé à l'administrateur." }, { status: 403 });
    }

    const utilisateurs = await prisma.utilisateur.findMany({
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ utilisateurs });
  } catch (error) {
    console.error("GET /api/utilisateurs error:", error);
    return NextResponse.json(
      { error: "Impossible de lister les utilisateurs." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || profile.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé à l'administrateur." }, { status: 403 });
    }

    const body = await request.json();
    const id = String(body.id || "").trim();
    const role = String(body.role || "").trim().toUpperCase();

    if (!id || !VALID_ROLES.has(role)) {
      return NextResponse.json(
        { error: "Identifiant et rôle valide (CLIENT, ELEVEUR, ADMIN) requis." },
        { status: 400 }
      );
    }

    const updated = await prisma.utilisateur.update({
      where: { id },
      data: { role },
    });

    if (updated.supabaseId) {
      const adminClient = createAdminClient();
      if (adminClient) {
        await adminClient.auth.admin
          .updateUserById(updated.supabaseId, {
            app_metadata: { role },
          })
          .catch(() => null);
      }
    }

    return NextResponse.json({ utilisateur: updated });
  } catch (error) {
    console.error("PATCH /api/utilisateurs error:", error);
    return NextResponse.json(
      { error: "Impossible de modifier le rôle." },
      { status: 500 }
    );
  }
}
