import { getNewsletter, nomeGiorno, quando, segnalazioni } from "@/lib/newsletter";
import { Badge, Card, Kpi, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const TONO_STATO = { "in corso": "warn", completato: "ok", annullato: "neutral" } as const;

export default async function NewsletterPage() {
  const r = await getNewsletter();

  if (!r.ok) {
    return (
      <>
        <PageHeader title="Newsletter" subtitle="Iscritti e invii settimanali di Cosmonet.info" />
        <Card>
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm text-muted">{r.nota}</p>
            <Badge tone={r.aggiorna ? "warn" : "danger"}>{r.aggiorna ? "Da aggiornare" : "Errore"}</Badge>
          </div>
        </Card>
      </>
    );
  }

  const s = r.stato;
  const u = s.ultimo_invio;
  const avvisi = segnalazioni(s);

  return (
    <>
      <PageHeader
        title="Newsletter"
        subtitle="Iscritti e invii settimanali di Cosmonet.info"
        right={
          <a href={s.link_admin} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary hover:underline">
            Apri CosmoNewsletter in WordPress ↗
          </a>
        }
      />

      {avvisi.length > 0 && (
        <Card className="mb-5">
          <h2 className="mb-2 text-base font-semibold">Da controllare</h2>
          <ul className="space-y-2 text-sm">
            {avvisi.map((a, i) => (
              <li key={i} className="flex items-start gap-3">
                <Badge tone={a.gravita === "fail" ? "danger" : "warn"}>{a.gravita === "fail" ? "Problema" : "Avviso"}</Badge>
                <span>{a.testo}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-4 gap-5">
        <Kpi label="Iscritti confermati" value={s.iscritti.confermati.toLocaleString("it-IT")} tone="ok" hint="ricevono la newsletter" />
        <Kpi label="In attesa di conferma" value={s.iscritti.in_attesa} hint="non hanno ancora cliccato il link" />
        <Kpi label="Disiscritti" value={s.iscritti.disiscritti} />
        <Kpi label="Nuovi negli ultimi 30 giorni" value={s.iscritti.nuovi_30g} hint={`${s.iscritti.nuovi_7g} negli ultimi 7`} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-5">
        <Card>
          <div className="flex items-start justify-between">
            <h2 className="text-base font-semibold">Prossimo invio</h2>
            <Badge tone={s.automatico ? "ok" : "warn"}>{s.automatico ? "Automatico attivo" : "Automatico spento"}</Badge>
          </div>
          <p className="mt-3 text-lg font-semibold">{s.automatico ? quando(s.prossimo) : "Nessuno programmato"}</p>
          <p className="mt-1 text-sm text-muted">
            Ogni {nomeGiorno(s.giorno)} alle {String(s.ora).padStart(2, "0")}:00, dal mittente {s.mittente}.
          </p>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <h2 className="text-base font-semibold">Ultimo invio</h2>
            {u && <Badge tone={TONO_STATO[u.stato]}>{u.stato}</Badge>}
          </div>
          {u ? (
            <>
              <p className="mt-3 text-sm">
                <span className="font-semibold">{u.inviate.toLocaleString("it-IT")}</span> mail inviate
                {u.fallite > 0 && (
                  <>
                    , <span className="font-semibold text-danger">{u.fallite} non riuscite</span>
                  </>
                )}{" "}
                · {u.articoli} articoli
              </p>
              <p className="mt-1 text-sm text-muted">
                Avviato: {quando(u.avviato)}
                {u.finito ? ` · finito: ${quando(u.finito)}` : ""} · {u.manuale ? "a mano" : "automatico"}
              </p>
              {u.oggetto && <p className="mt-1 text-sm text-muted">Oggetto: {u.oggetto}</p>}
              {u.errore && <p className="mt-2 text-sm text-danger">Ultimo errore: {u.errore}</p>}
            </>
          ) : (
            <p className="mt-3 text-sm text-muted">Nessun invio ancora.</p>
          )}
        </Card>
      </div>

      <p className="mt-6 text-xs text-muted">
        Dati letti dal plugin CosmoNewsletter v{s.versione} sul sito. Da qui non si invia nulla: iscritti, prove e invii a mano si gestiscono in WordPress.
        «Nuovi» conta le conferme dalla data indicata: gli iscritti importati dal vecchio plugin risultano confermati il giorno dell&apos;importazione (2 dicembre 2026).
      </p>
    </>
  );
}
