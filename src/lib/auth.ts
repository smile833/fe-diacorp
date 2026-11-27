import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type UserRole = "CLIENT" | "ELEVEUR" | "ADMIN";

export async function syncUtilisateurProfile(params: {
  supabaseId?: string | null;
  email: string;
  nom?: string | null;
}) {
  const normalizedEmail = params.email.trim().toLowerCase();
  const fallbackName =
    params.nom?.trim() || normalizedEmail.split("@")[0] || "Utilisateur";

  const existing = await prisma.utilisateur.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    const updated =
      params.supabaseId && !existing.supabaseId
        ? await prisma.utilisateur.update({
            where: { id: existing.id },
            data: { supabaseId: params.supabaseId },
          })
        : existing;
    return updated;
  }

  // Le tout premier utilisateur inscrit devient automatiquement ADMIN
  const totalUsers = await prisma.utilisateur.count();
  const role: UserRole = totalUsers === 0 ? "ADMIN" : "CLIENT";

  const created = await prisma.utilisateur.create({
    data: {
      email: normalizedEmail,
      nom: fallbackName,
      supabaseId: params.supabaseId ?? null,
      role,
    },
  });

  // Synchroniser le rôle dans Supabase Auth app_metadata si la clé service_role est configurée
  if (params.supabaseId) {
    const adminClient = createAdminClient();
    if (adminClient) {
      await adminClient.auth.admin
        .updateUserById(params.supabaseId, {
          app_metadata: { role },
        })
        .catch(() => null);
    }
  }

  return created;
}

export async function getCurrentUserWithRole() {
  const supabase = await createClient();
  if (!supabase) {
    return { authUser: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { authUser: null, profile: null };
  }

  const profile = await syncUtilisateurProfile({
    supabaseId: user.id,
    email: user.email,
    nom:
      (user.user_metadata?.nom as string | undefined) ||
      (user.user_metadata?.full_name as string | undefined),
  });

  return { authUser: user, profile };
}
