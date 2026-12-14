/**
 * Innehållsversioner. En sparfil bär den innehållsversion den spelades med, och spelas alltid upp
 * med samma regler. Scener som läggs till senare får `since` och visas bara i genomspel som började
 * med den versionen eller senare. På så sätt fortsätter äldre sparfiler att gå att spela upp.
 * Se docs/sparfil.md.
 */
export const CONTENTS = ["sasong-1", "sasong-1.1", "sasong-1.2"] as const;
export const CONTENT_VERSION: string = CONTENTS[CONTENTS.length - 1];

/** Har innehållet `c` (en sparfils version) med det som infördes i `since`? */
export function contentAtLeast(c: string | undefined, since: string): boolean {
  const have = CONTENTS.indexOf((c ?? CONTENT_VERSION) as (typeof CONTENTS)[number]);
  const need = CONTENTS.indexOf(since as (typeof CONTENTS)[number]);
  if (need < 0) throw new Error(`Okänd innehållsversion ${since}`);
  return have >= need;
}
