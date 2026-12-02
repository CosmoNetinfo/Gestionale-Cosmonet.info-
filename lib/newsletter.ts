import { tfetch } from "./http";

/**
 * Stato della newsletter di Cosmonet (plugin CosmoNewsletter, versione 1.1.0 o successiva).
 * Il plugin espone /wp-json/cosmo-newsletter/v1/stato, leggibile solo da un amministratore:
 * usiamo le stesse credenziali WordPress già collegate (WP_BASE_URL, WP_USER, WP_APP_PASSWORD).
 * Sola lettura: da qui non si invia nulla, gli invii si gestiscono in WordPress.
 */
export interface NewsletterStato {
  versione: string;
  ora_server: number;
  automatico: boolean;
  giorno: number;
  ora: number;
  prossimo: number | null;
  iscritti: { confermati: number; in_attesa: number; disiscritti: number; nuovi_7g: number; nuovi_30g: number };
  ultimo_invio: {
    stato: "in corso" | "completato" | "annullato";
    inviate: number;
    fallite: number;
    articoli: number;
    avviato: number | null;
    finito: number | null;
    manuale: boolean;
    oggetto: string;
    errore: string;
  } | null;
  ultima_nota: { quando: number; testo: string } | null;
  mittente: string;
  link_admin: string;
}

export type NewsletterRisultato = { ok: true; stato: NewsletterStato } | { ok: false; nota: string; aggiorna?: boolean };

const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
export const nomeGiorno = (n: number) => GIORNI[((n % 7) + 7) % 7];

export async function getNewsletter(): Promise<NewsletterRisultato> {
  const base = process.env.WP_BASE_URL?.replace(/\/$/, "");
  const user = process.env.WP_USER;
  const pass = process.env.WP_APP_PASSWORD;
  if (!base || !user || !pass) {
    return { ok: false, nota: "WordPress non è collegato: mancano WP_BASE_URL, WP_USER e WP_APP_PASSWORD." };
  }
  try {
    const res = await tfetch(`${base}/wp-json/cosmo-newsletter/v1/stato`, {
      headers: { Authorization: "Basic " + Buffer.from(`${user}:${pass}`).toString("base64") },
      cache: "no-store",
    });
    if (res.status === 404) {
      return {
        ok: false,
        aggiorna: true,
        nota: "Il sito non ha ancora l'endpoint di stato: installa CosmoNewsletter 1.1.0 (o successiva) da Plugin → Aggiungi plugin → Carica plugin, sostituendo la versione attuale.",
      };
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, nota: `WordPress ha rifiutato la richiesta (${res.status}): l'utente della password applicazione deve essere amministratore.` };
    }
    if (!res.ok) return { ok: false, nota: `WordPress ha risposto con errore ${res.status}.` };
    return { ok: true, stato: (await res.json()) as NewsletterStato };
  } catch (e) {
    return { ok: false, nota: e instanceof Error ? e.message : "Errore di rete" };
  }
}

/** Data e ora italiane da un timestamp Unix in secondi. */
export function quando(ts: number | null | undefined): string {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleString("it-IT", {
    timeZone: "Europe/Rome",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Cosa c'è da segnalare. Ritorna una lista vuota se tutto è in regola.
 *  - invio automatico spento
 *  - nessun invio programmato pur con l'automatico attivo (il cron di WordPress si è fermato)
 *  - ultimo invio con mail non riuscite, o fermo "in corso" da più di un'ora
 *  - ultimo tentativo saltato (per esempio per mancanza di articoli)
 */
export function segnalazioni(s: NewsletterStato): { gravita: "warn" | "fail"; testo: string }[] {
  const out: { gravita: "warn" | "fail"; testo: string }[] = [];
  if (!s.automatico) out.push({ gravita: "warn", testo: "L'invio automatico è spento: la newsletter non parte da sola." });
  if (s.automatico && !s.prossimo) {
    out.push({ gravita: "fail", testo: "L'invio automatico è attivo ma non c'è nessun invio programmato: salva di nuovo le impostazioni del plugin." });
  }
  const u = s.ultimo_invio;
  if (u) {
    if (u.fallite > 0) {
      out.push({
        gravita: "fail",
        testo: `Nell'ultimo invio ${u.fallite} mail su ${u.inviate + u.fallite} non sono partite${u.errore ? `: ${u.errore}` : "."}`,
      });
    }
    if (u.stato === "in corso" && u.avviato && s.ora_server - u.avviato > 3600) {
      out.push({ gravita: "fail", testo: "L'ultimo invio risulta «in corso» da più di un'ora: il cron di WordPress potrebbe essersi fermato." });
    }
  }
  if (s.ultima_nota) out.push({ gravita: "warn", testo: `Ultimo tentativo saltato (${quando(s.ultima_nota.quando)}): ${s.ultima_nota.testo}` });
  return out;
}
