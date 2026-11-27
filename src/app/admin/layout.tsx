import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUserWithRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";

async function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { authUser, profile } = await getCurrentUserWithRole();

  if (!authUser || !profile) {
    redirect("/login?redirect=/admin");
  }

  if (!["ADMIN", "ELEVEUR"].includes(profile.role.toUpperCase())) {
    redirect("/login?error=acces_refuse");
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-neutral-100">
      <AdminNav nom={profile.nom} email={profile.email} role={profile.role} />
      {children}
    </div>
  );
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-[#D4AF37]">
          Vérification des droits d&apos;accès...
        </div>
      }
    >
      <AdminAuthGuard>{children}</AdminAuthGuard>
    </Suspense>
  );
}
