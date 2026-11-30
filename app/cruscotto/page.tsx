import Link from "next/link";
import { loadArticles } from "@/lib/articles";
import { PERIODI, getGscPeriod, getGscStats, normUrl, opportunity } from "@/lib/gsc";
import { leggiMessaggi, messaggiAttivi } from "@/lib/messaggi";
import { daysSinceTouched, fasciaPerGiorni, isToReview, reviewDays } from "@/lib/review";
import { Periodo } from "@/components/Periodo";
import { RefreshButton } from "@/components/RefreshButton";
import { Badge, Card, DemoBanner } from "@/components/ui";

export const dynamic = "force-dynamic";

const fmt = (v: number) => v.toLocaleString("it-IT");
const dm = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

function Delta({ cur, prev, invert = false }: { cur: number; prev?: number; invert?: boolean }) {
  if (prev === undefined || prev === 0) return <span className="text-xs text-muted">nessun confronto</span>;
  const pct = ((cur - prev) / prev) * 100;
  const good = invert ? pct < 0 : pct > 0;
  const neutro = Math.abs(pct) < 0.5;
  const cls = neutro ? "bg-canvas text-muted" : good ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger";
  return (
    <span className={"rounded-full px-2 py-0.5 text-xs font-medium " + cls}>
      {pct > 0 ? "▲ +" : pct < 0 ? "▼ " : ""}
      {pct.toFixed(1).replace(".", ",")}%
    </span>
  );
}

/** Istogramma a barre in SVG: ogni barra è un giorno, l'ultima è evidenziata. */
function Barre({ data, labels }: { data: number[]; labels: string[] }) {
  const W = 720;
  const H = 150;
  const n = data.length;
  const max = Math.max(1, ...data);
  const gap = 3;
  const bw = (W - gap * (n - 1)) / n;
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="Click giornalieri da Search Console">
      {data.map((v, i) => {
        const h = Math.max(2, (v / max) * H);
        const ultima = i === n - 1;
        return (
          <rect
            key={i}
            x={i * (bw + gap)}
            y={H - h}
            width={bw}
            height={h}
            rx={Math.min(3, bw / 2)}
            fill={ultima ? "var(--primary-dark)" : "var(--primary)"}
            opacity={ultima ? 1 : 0.35 + 0.65 * (v / max)}
          >
            <title>{`${labels[i]}: ${fmt(v)}`}</title>
          </rect>
        );
      })}
      <text x={0} y={H + 14} fontSize="11" fill="var(--muted)">{labels[0]}</text>
      <text x={W} y={H + 14} fontSize="11" fill="var(--muted)" textAnchor="end">{labels[n - 1]} · ultimo giorno</text>
    </svg>
  );
}

export default async function Cruscotto({ searchParams }: { searchParams?: { p?: string } }) {
  const periodo = PERIODI.find((x) => x.id === searchParams?.p) ?? PERIODI[2];
  const [{ articles, demo, note }, per, gsc, msg] = await Promise.all([
    loadArticles(),
    getGscPeriod(periodo.days),
    getGscStats(),
    messaggiAttivi() ? leggiMessaggi(50) : Promise.resolve({ ok: false, messaggi: [], errore: "Non collegato" }),
  ]);

  const oggi = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const pot = (a: (typeof articles)[number]) => (gsc.configured ? opportunity(gsc.byUrl.get(normUrl(a.url))) : 0);
  const pubblicati = articles.filter((a) => a.status === "publish");
  const programmati = articles.filter((a) => a.status === "future");
  const bozze = articles.filter((a) => a.status === "draft" || a.status === "pending");
  const daRivedere = articles
    .filter(isToReview)
    .sort((a, b) => pot(b) - pot(a) || daysSinceTouched(b) - daysSinceTouched(a));
  const nonLetti = msg.ok ? msg.messaggi.filter((m) => m.letto === false) : [];

  const ultimi = per.points.slice(-Math.max(periodo.days, 14));
  const picco = ultimi.reduce((m, p) => (p.clicks > m.clicks ? p : m), { date: "", clicks: 0 } as (typeof ultimi)[number]);

  // Articoli con più click nel periodo di 90 giorni di Search Console
  const top = pubblicati
    .map((a) => ({ a, s: gsc.byUrl.get(normUrl(a.url)) }))
    .filter((x) => x.s && x.s.clicks > 0)
    .sort((x, y) => (y.s?.clicks ?? 0) - (x.s?.clicks ?? 0))
    .slice(0, 8);
  const maxClick = Math.max(1, ...top.map((x) => x.s?.clicks ?? 0));

  // Avviso principale: la cosa più importante da fare adesso, in base ai dati reali
  const critici = daRivedere.filter((a) => fasciaPerGiorni(daysSinceTouched(a)).key === "critico").length;
  const avviso =
    nonLetti.length > 0
      ? { testo: `${nonLetti.length} ${nonLetti.length === 1 ? "messaggio non letto" : "messaggi non letti"} dal modulo contatti.`, href: "/messaggi", cta: "Leggi" }
      : daRivedere.length > 0
      ? {
          testo: `${daRivedere.length} articoli non toccati da più di ${reviewDays()} giorni${critici ? `, di cui ${critici} in fascia critica` : ""}.`,
          href: "/prossimo",
          cta: "Rivedi il prossimo",
        }
      : null;

  return (
    <>
      <div className="mb-1 text-xs text-muted">
        <Link href="/" className="hover:text-primary">Cosmo Control</Link> / Cruscotto
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-tight text-ink">Cruscotto</h1>
          <p className="mt-1 text-sm capitalize text-muted">{oggi}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Periodo attivo={periodo.id} base="/cruscotto" />
          <RefreshButton />
          <Link href="/pubblica" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-dark">
            + Pubblica
          </Link>
        </div>
      </div>

      {demo && note && <DemoBanner reason={note} />}

      {/* Blocco principale: click del periodo */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted">
              Click da Google · {periodo.label.toLowerCase()}
            </div>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-4xl font-semibold text-ink sm:text-5xl">{fmt(per.cur.clicks)}</span>
              <Delta cur={per.cur.clicks} prev={per.prev?.clicks} />
            </div>
            {per.start && (
              <div className="mt-1 text-xs text-muted">
                dal {dm(per.start)} al {dm(per.end)} · dati reali di Search Console
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm sm:gap-8">
            <div>
              <div className="text-xs text-muted">Impressioni</div>
              <div className="mt-0.5 font-semibold">{fmt(per.cur.impressions)}</div>
            </div>
            <div>
              <div className="text-xs text-muted">CTR</div>
              <div className="mt-0.5 font-semibold">{(per.cur.ctr * 100).toFixed(2).replace(".", ",")}%</div>
            </div>
            <div>
              <div className="text-xs text-muted">Posizione</div>
              <div className="mt-0.5 font-semibold">{per.cur.position.toFixed(1).replace(".", ",")}</div>
            </div>
          </div>
        </div>
        {ultimi.length > 0 ? (
          <div className="mt-5">
            <Barre data={ultimi.map((p) => p.clicks)} labels={ultimi.map((p) => dm(p.date))} />
            {picco.clicks > 0 && (
              <p className="mt-2 text-xs text-muted">
                Giorno migliore: {dm(picco.date)} con {fmt(picco.clicks)} click.
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">{per.note ?? "Nessun dato da Search Console al momento."}</p>
        )}
      </Card>

      {/* Avviso principale */}
      {avviso && (
        <div className="mt-5 flex flex-col gap-3 rounded-card border border-primary/25 bg-primary-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-primary-dark">
            <strong>Da fare ora.</strong> {avviso.testo}
          </div>
          <Link href={avviso.href} className="shrink-0 rounded-lg bg-primary px-3 py-2 text-center text-sm font-medium text-white hover:bg-primary-dark">
            {avviso.cta}
          </Link>
        </div>
      )}

      {/* Stato dei contenuti */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {[
          { l: "Pubblicati", v: pubblicati.length, href: "/archivio" },
          { l: "Programmati", v: programmati.length, href: "/coda" },
          { l: "Bozze e in revisione", v: bozze.length, href: "/archivio" },
          { l: "Da rivedere", v: daRivedere.length, href: "/rivedere" },
        ].map((k) => (
          <Link key={k.l} href={k.href}>
            <Card className="h-full hover:border-primary">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">{k.l}</div>
              <div className="mt-2 text-2xl font-semibold">{fmt(k.v)}</div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        {/* Tabella: articoli che portano più click */}
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-base font-semibold">Articoli che portano più click</h2>
            <span className="text-xs text-muted">ultimi {gsc.days} giorni</span>
          </div>
          {top.length === 0 ? (
            <p className="text-sm text-muted">{gsc.note ?? "Nessun dato per articolo al momento."}</p>
          ) : (
            <ul className="divide-y divide-line">
              {top.map(({ a, s }) => (
                <li key={a.id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <a href={a.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-sm font-medium hover:text-primary">
                      {a.title}
                    </a>
                    <span className="shrink-0 text-sm font-semibold">{fmt(s?.clicks ?? 0)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${((s?.clicks ?? 0) / maxClick) * 100}%` }} />
                    </div>
                    <span className="shrink-0 text-xs text-muted">
                      pos. {(s?.position ?? 0).toFixed(1).replace(".", ",")} · CTR {((s?.ctr ?? 0) * 100).toFixed(1).replace(".", ",")}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Coda: serve una tua decisione */}
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-base font-semibold">Serve te</h2>
            <Badge tone={nonLetti.length + daRivedere.length > 0 ? "warn" : "ok"}>
              {nonLetti.length + Math.min(daRivedere.length, 5)} in coda
            </Badge>
          </div>
          <ul className="divide-y divide-line">
            {nonLetti.slice(0, 3).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{m.oggetto || "Messaggio dal sito"}</div>
                  <div className="truncate text-xs text-muted">{m.nome || m.email}</div>
                </div>
                <Link href="/messaggi" className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-primary hover:border-primary">
                  Apri
                </Link>
              </li>
            ))}
            {daRivedere.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{a.title}</div>
                  <div className="text-xs text-muted">{daysSinceTouched(a)} giorni fermo</div>
                </div>
                <Link href="/rivedere" className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-primary hover:border-primary">
                  Rivedi
                </Link>
              </li>
            ))}
            {nonLetti.length === 0 && daRivedere.length === 0 && (
              <li className="py-3 text-sm text-muted">Niente in attesa: è tutto a posto.</li>
            )}
          </ul>
        </Card>
      </div>
    </>
  );
}
