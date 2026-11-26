export function formatFCFA(amount: number): string {
  return (
    new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(Math.round(amount)) + " FCFA"
  );
}

export function formatDateFR(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export const ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; badgeClass: string; dotClass: string }
> = {
  PENDING: {
    label: "En attente",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    dotClass: "bg-amber-400",
  },
  PAID: {
    label: "Payée (MoMo)",
    badgeClass: "bg-[#D4AF37]/15 text-[#f6e29c] border-[#D4AF37]/40",
    dotClass: "bg-[#D4AF37]",
  },
  PREPARING: {
    label: "En préparation",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-400/30",
    dotClass: "bg-sky-400",
  },
  DELIVERED: {
    label: "Livrée",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    dotClass: "bg-emerald-400",
  },
  CANCELLED: {
    label: "Annulée",
    badgeClass: "bg-[#E63946]/15 text-[#ff8a93] border-[#E63946]/40",
    dotClass: "bg-[#E63946]",
  },
};

export const MOBILE_MONEY_MERCHANT = {
  company: "FE-DIA Corp.",
  merchantCode: process.env.NEXT_PUBLIC_MOBILE_MONEY_CODE ?? "",
  primaryNumber: process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER ?? "",
  secondaryNumber: process.env.NEXT_PUBLIC_MOBILE_MONEY_SECONDARY_NUMBER ?? "",
  providers: [],
};
