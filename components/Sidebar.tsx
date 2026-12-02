"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sezioni: { titolo: string; voci: { href: string; label: string; icon: string }[] }[] = [
  {
    titolo: "Ogni giorno",
    voci: [
      { href: "/", label: "Panoramica", icon: "◧" },
      { href: "/cruscotto", label: "Cruscotto", icon: "▦" },
      { href: "/rivedere", label: "Da rivedere", icon: "⚠" },
      { href: "/da-scrivere", label: "Da scrivere", icon: "✐" },
      { href: "/messaggi", label: "Messaggi sito", icon: "✉" },
      { href: "/posta", label: "Posta", icon: "@" },
      { href: "/agenda", label: "Agenda", icon: "☑" },
      { href: "/coda", label: "Coda", icon: "☷" },
      { href: "/pubblica", label: "Pubblica", icon: "➤" },
    ],
  },
  {
    titolo: "Articoli",
    voci: [
      { href: "/sito", label: "Sito", icon: "▤" },
      { href: "/opportunita", label: "Opportunità", icon: "◆" },
      { href: "/salute", label: "Salute del sito", icon: "✚" },
      { href: "/link", label: "Link e immagini", icon: "⛓" },
      { href: "/indicizzazione", label: "Indicizzazione", icon: "◎" },
      { href: "/velocita", label: "Velocità", icon: "⚡" },
      { href: "/plugin", label: "Plugin e snippet", icon: "✦" },
    ],
  },
  {
    titolo: "Statistiche",
    voci: [
      { href: "/grafici", label: "Grafici", icon: "▥" },
      { href: "/report", label: "Report", icon: "☑" },
      { href: "/avvisi", label: "Avvisi", icon: "⚑" },
      { href: "/ricerche", label: "Ricerche", icon: "⌕" },
      { href: "/segmenti", label: "Segmenti", icon: "◐" },
      { href: "/impatto", label: "Impatto revisioni", icon: "↗" },
    ],
  },
  {
    titolo: "Social e community",
    voci: [
      { href: "/facebook", label: "Facebook", icon: "f" },
      { href: "/facebook/attivita", label: "Commenti FB", icon: "💬" },
      { href: "/discord", label: "Discord", icon: "d" },
      { href: "/newsletter", label: "Newsletter", icon: "✉" },
      { href: "/canali", label: "Canali", icon: "☰" },
    ],
  },
  {
    titolo: "Strumenti",
    voci: [
      { href: "/repository", label: "Repository", icon: "⌥" },
      { href: "/memo", label: "Cosmo Memo", icon: "✎" },
      { href: "/archivio", label: "Archivio", icon: "▣" },
      { href: "/stato-360", label: "Stato 360", icon: "◉" },
      { href: "/stato", label: "Stato servizi", icon: "●" },
      { href: "/debug", label: "Debug", icon: "✱" },
      { href: "/impostazioni", label: "Impostazioni", icon: "⚙" },
    ],
  },
];

export default function Sidebar({ aperto = false, onChiudi }: { aperto?: boolean; onChiudi?: () => void }) {
  const pathname = usePathname();
  // Voce attiva = quella con il percorso più lungo che corrisponde (così «Facebook» non resta acceso su «Commenti FB»)
  const tutte = sezioni.flatMap((s) => s.voci.map((v) => v.href));
  const attiva =
    tutte
      .filter((h) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(h + "/")))
      .sort((x, y) => y.length - x.length)[0] ?? "";

  return (
    <aside
      className={
        "fixed inset-y-0 left-0 z-40 flex h-screen w-[min(var(--sidebar-width),85vw)] shrink-0 flex-col border-r border-line bg-surface transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:w-[var(--sidebar-width)] lg:translate-x-0 " +
        (aperto ? "translate-x-0" : "-translate-x-full")
      }
    >
      <div className="flex items-center gap-3 px-6 py-4">
        <svg viewBox="0 0 512 512" className="h-9 w-9 shrink-0" role="img" aria-label="Cosmo Control">
          <defs>
            <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#2b86d1" />
              <stop offset="1" stopColor="#174f80" />
            </linearGradient>
          </defs>
          <rect width="512" height="512" rx="116" fill="url(#logo-g)" />
          <path
            d="M 348 179 A 120 120 0 1 0 348 333"
            fill="none"
            stroke="#fff"
            strokeWidth="64"
            strokeLinecap="round"
          />
          <circle cx="392" cy="256" r="26" fill="#fff" />
        </svg>
        <div className="leading-tight">
          <div className="text-lg font-bold text-ink">Cosmo Control</div>
          <div className="text-sm text-muted">cosmonet.info</div>
        </div>
        <button
          type="button"
          onClick={onChiudi}
          aria-label="Chiudi il menu"
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg border border-line text-lg text-muted lg:hidden"
        >
          ✕
        </button>
      </div>

      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("cc-open-search"))}
        className="mx-3 mb-2 flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[15px] font-medium text-muted hover:border-primary hover:text-primary"
      >
        <span>Cerca…</span>
        <span className="hidden text-xs lg:inline">⌘K</span>
      </button>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-2">
        {sezioni.map((sez) => (
          <div key={sez.titolo} className="mb-1">
            <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
              {sez.titolo}
            </div>
            {sez.voci.map((p) => {
              const active = p.href === attiva;
              return (
                <Link
                  key={p.href}
                  href={p.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-[16px] font-semibold transition-colors " +
                    (active
                      ? "bg-primary text-white"
                      : "text-ink hover:bg-primary-soft hover:text-primary-dark")
                  }
                >
                  <span className="w-7 text-center text-xl">{p.icon}</span>
                  {p.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="flex items-center justify-between border-t border-line px-6 py-3 text-sm text-muted">
        <span>Uso personale</span>
        <form method="post" action="/api/logout">
          <button type="submit" className="font-medium hover:text-primary">
            Esci
          </button>
        </form>
      </div>
    </aside>
  );
}
