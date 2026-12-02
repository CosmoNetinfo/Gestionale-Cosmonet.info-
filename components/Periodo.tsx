import Link from "next/link";
import { PERIODI } from "@/lib/gsc";

/** Selettore del periodo: giorno, settimana, mese, 3 mesi, anno (link, nessun JavaScript). */
export function Periodo({ attivo, base = "/" }: { attivo: string; base?: string }) {
  return (
    <div className="flex max-w-full overflow-x-auto rounded-lg border sm:inline-flex border-line bg-white p-1 text-sm">
      {PERIODI.map((p) => (
        <Link
          key={p.id}
          href={`${base}?p=${p.id}`}
          scroll={false}
          className={
            "flex-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-center text-[13px] font-medium sm:flex-none sm:px-3 sm:text-sm " +
            (p.id === attivo ? "bg-primary text-white" : "text-muted hover:text-ink")
          }
        >
          {p.label}
        </Link>
      ))}
    </div>
  );
}
