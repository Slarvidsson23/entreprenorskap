/**
 * Lagring i webbläsaren. Ett aktivt genomspel, ett arkiv med tidigare genomspel och utkast till formulär.
 *
 * - Det aktiva genomspelet har ett id och ett revisionsnummer. En flik skriver bara om det som ligger
 *   sparat fortfarande är den revision fliken läste. Annars har en annan flik hunnit före, och fliken
 *   får ett konfliktbesked i stället för att skriva över.
 * - Innan ett genomspel ersätts (ny säsong, ny omvärld, byte av bolag, omspel, inläst sparfil) läggs det
 *   i arkivet. Arkivet rymmer de tolv senaste.
 * - Allt är frivilligt för spelet: om lagring saknas går det att spela, och spelaren får veta att inget sparas.
 */
import type { SaveFile } from "../engine/campaign";

export const KEY = "entreprenorskapslyftet-v4";
export const ARCHIVE_KEY = "entreprenorskapslyftet-v4-arkiv";
export const DRAFT_KEY = "entreprenorskapslyftet-v4-utkast";
const ARCHIVE_MAX = 12;

export interface Slot {
  id: string; // genomspelets id, följer med sparfilen
  rev: number; // ökar vid varje sparning
  name: string; // "Digitalt beslutsstöd, genomspel 3" eller "… omspel från klockan 16"
  savedAt: string; // ISO-tid
  save: SaveFile;
  parent?: { id: string; from: string }; // för ett omspel: originalet och punkten det spelades om från
}

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export type SaveResult = { ok: true; rev: number } | { ok: false; reason: "konflikt" | "fel"; message: string };

export function newId(): string {
  const r = Math.floor(Math.random() * 2 ** 32).toString(36);
  return `${Date.now().toString(36)}-${r}`;
}

/** Läs ett sparat värde. Äldre sparningar (bara en SaveFile) får id och revision 0. */
export function parseSlot(raw: string | null): Slot | null {
  if (!raw) return null;
  try {
    const x = JSON.parse(raw);
    if (x && typeof x === "object" && "save" in x && "id" in x) return x as Slot;
    if (x && typeof x === "object" && "commands" in x) return { id: "aldre", rev: 0, name: "Sparat genomspel", savedAt: "", save: x as SaveFile };
  } catch {
    /* trasigt värde */
  }
  return null;
}

export class Store {
  /** Revisionen den här fliken senast läste eller skrev för sitt genomspel. */
  private seen: { id: string; rev: number } | null = null;
  conflict = false;

  constructor(private kv: KV | null) {}

  get available(): boolean {
    if (!this.kv) return false;
    try {
      this.kv.setItem(`${KEY}-test`, "1");
      this.kv.removeItem(`${KEY}-test`);
      return true;
    } catch {
      return false;
    }
  }

  current(): Slot | null {
    try {
      return parseSlot(this.kv?.getItem(KEY) ?? null);
    } catch {
      return null;
    }
  }

  /** Fliken tar över det sparade genomspelet. */
  adopt(slot: Slot | null) {
    this.seen = slot ? { id: slot.id, rev: slot.rev } : null;
    this.conflict = false;
  }

  /** Har någon annan flik sparat efter det den här fliken senast såg? */
  stale(): boolean {
    const cur = this.current();
    if (!this.seen) return !!cur;
    return !cur || cur.id !== this.seen.id || cur.rev !== this.seen.rev;
  }

  /** Skriv det aktiva genomspelet. Vägrar om en annan flik har sparat något nyare. */
  write(id: string, name: string, save: SaveFile, parent?: Slot["parent"]): SaveResult {
    if (!this.kv) return { ok: false, reason: "fel", message: "Webbläsaren tillåter inte lagring här." };
    const stored = this.current();
    if (stored && this.seen && (stored.id !== this.seen.id || stored.rev !== this.seen.rev)) {
      this.conflict = true;
      return { ok: false, reason: "konflikt", message: "Spelet har ändrats i en annan flik." };
    }
    if (stored && !this.seen && stored.id !== id) {
      this.conflict = true;
      return { ok: false, reason: "konflikt", message: "Ett annat genomspel är sparat i en annan flik." };
    }
    const rev = (stored && stored.id === id ? stored.rev : 0) + 1;
    const slot: Slot = { id, rev, name, savedAt: new Date().toISOString(), save, ...(parent ? { parent } : {}) };
    try {
      this.kv.setItem(KEY, JSON.stringify(slot));
    } catch (e) {
      return { ok: false, reason: "fel", message: (e as Error).name === "QuotaExceededError" ? "Lagringen i webbläsaren är full." : "Webbläsaren tillåter inte lagring här." };
    }
    this.seen = { id, rev };
    this.conflict = false;
    return { ok: true, rev };
  }

  /** Ta bort det aktiva genomspelet efter att det lagts i arkivet. */
  clear() {
    try {
      this.kv?.removeItem(KEY);
    } catch {
      /* ingen lagring */
    }
    this.seen = null;
    this.conflict = false;
  }

  /** Lägg ett genomspel i arkivet. Samma id ersätter den äldre posten. */
  archive(slot: Slot) {
    if (!this.kv || !slot.save.commands.length) return;
    const list = this.archived().filter((x) => x.id !== slot.id);
    list.unshift({ ...slot, savedAt: slot.savedAt || new Date().toISOString() });
    try {
      this.kv.setItem(ARCHIVE_KEY, JSON.stringify(list.slice(0, ARCHIVE_MAX)));
    } catch {
      // Lagringen är full: släpp den äldsta och försök igen en gång.
      try {
        this.kv.setItem(ARCHIVE_KEY, JSON.stringify(list.slice(0, Math.max(1, list.length - 2))));
      } catch {
        /* arkivet kunde inte sparas */
      }
    }
  }

  archived(): Slot[] {
    try {
      const raw = this.kv?.getItem(ARCHIVE_KEY);
      const list = raw ? (JSON.parse(raw) as Slot[]) : [];
      return Array.isArray(list) ? list.filter((x) => x && x.save && Array.isArray(x.save.commands)) : [];
    } catch {
      return [];
    }
  }

  takeFromArchive(id: string): Slot | null {
    const list = this.archived();
    const hit = list.find((x) => x.id === id) ?? null;
    if (!hit || !this.kv) return hit;
    try {
      this.kv.setItem(ARCHIVE_KEY, JSON.stringify(list.filter((x) => x.id !== id)));
    } catch {
      /* lämna arkivet orört */
    }
    return hit;
  }

  // ---- utkast till formulär ----
  drafts(): Record<string, Record<string, string>> {
    try {
      return JSON.parse(this.kv?.getItem(DRAFT_KEY) ?? "{}") ?? {};
    } catch {
      return {};
    }
  }
  setDraft(key: string, values: Record<string, string> | null) {
    if (!this.kv) return;
    const all = this.drafts();
    if (values && Object.keys(values).length) all[key] = values;
    else delete all[key];
    try {
      this.kv.setItem(DRAFT_KEY, JSON.stringify(all));
    } catch {
      /* utkast är en bekvämlighet */
    }
  }
}
