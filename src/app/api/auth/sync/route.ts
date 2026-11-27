import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole, syncUtilisateurProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const { profile } = await getCurrentUserWithRole();
    return NextResponse.json({ user: profile });
  } catch (error) {
    console.error("GET /api/auth/sync error:", error);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase Auth n'est pas encore configuré dans .env." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    let body: { email?: string; nom?: string; supabaseId?: string } = {};
    try {
      body = await request.json();
    } catch {
      // Corps vide accepté si session active
    }

    const email = user?.email || body.email;
    if (!email) {
      return NextResponse.json(
        { error: "Session utilisateur requise." },
        { status: 401 }
      );
    }

    const profile = await syncUtilisateurProfile({
      supabaseId: user?.id || body.supabaseId,
      email,
      nom:
        body.nom ||
        (user?.user_metadata?.nom as string | undefined) ||
        (user?.user_metadata?.full_name as string | undefined),
    });

    return NextResponse.json({ utilisateur: profile });
  } catch (error) {
    console.error("POST /api/auth/sync error:", error);
    return NextResponse.json(
      { error: "Impossible de synchroniser le profil utilisateur." },
      { status: 500 }
    );
  }
}
