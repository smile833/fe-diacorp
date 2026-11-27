import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FE-DIA Corp. | Excellence Avicole & Céréalière",
  description:
    "Plateforme futuriste de commande et de gestion pour FE-DIA Corp. — Vente de poulets sélectionnés et de mil premium.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0a0a0a] text-neutral-100 selection:bg-[#D4AF37]/30 selection:text-[#f6e29c]">
        {children}
      </body>
    </html>
  );
}
