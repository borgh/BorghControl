/**
 * Navegação "detalhe" a partir dos cards do Dashboard: leva para Contas a Pagar/Receber
 * já filtradas pelos lançamentos que compõem o número clicado.
 *
 * Os cards do Dashboard somam por COMPETÊNCIA (mês/ano do lançamento); por isso este modo
 * usa os mesmos critérios e não o vencimento — assim o total listado bate com o card.
 */
export type GrupoDrill = "essencial" | "lazer" | "investimento";

export type Drill = {
  mes: number;              // 0 = ano inteiro
  ano: number;
  semPeriodo: boolean;      // sem restrição de período (ex.: "Vence em breve")
  ate: boolean;             // acumulado até o período
  grupo: GrupoDrill[];
  cat: number | null;       // 0 = sem categoria
  inv: boolean;             // só receitas investidas (soma o valor investido)
  semCancelados: boolean;
  titulo: string;
  ver: { label: string; href: string } | null;   // atalho para a outra parte do mesmo total
};

export type DrillOpts = {
  mes?: number; ano?: number; ate?: boolean; grupo?: GrupoDrill[]; cat?: number;
  status?: string; inv?: boolean; semCancelados?: boolean; titulo: string;
  ver?: { label: string; href: string };
};

export function drillHref(path: "/despesas" | "/receitas", o: DrillOpts): string {
  const p = new URLSearchParams();
  p.set("d", "1");
  if (o.ano !== undefined) { p.set("a", String(o.ano)); p.set("m", String(o.mes ?? 0)); }
  if (o.ate) p.set("ate", "1");
  if (o.grupo?.length) p.set("g", o.grupo.join(","));
  if (o.cat !== undefined) p.set("c", String(o.cat));
  if (o.status) p.set("status", o.status);
  if (o.inv) p.set("inv", "1");
  if (o.semCancelados) p.set("nc", "1");
  p.set("t", o.titulo);
  if (o.ver) { p.set("vl", o.ver.label); p.set("vh", o.ver.href); }
  return `${path}?${p.toString()}`;
}

export function parseDrill(search: string): Drill | null {
  const p = new URLSearchParams(search);
  if (p.get("d") !== "1") return null;
  const a = p.get("a");
  const c = p.get("c");
  const grupos = (p.get("g") ?? "").split(",").filter((g): g is GrupoDrill => g === "essencial" || g === "lazer" || g === "investimento");
  return {
    mes: Number(p.get("m") ?? 0),
    ano: a ? Number(a) : 0,
    semPeriodo: !a,
    ate: p.get("ate") === "1",
    grupo: grupos,
    cat: c !== null && c !== "" ? Number(c) : null,
    inv: p.get("inv") === "1",
    semCancelados: p.get("nc") === "1",
    titulo: p.get("t") ?? "Filtro do Dashboard",
    ver: p.get("vh") && p.get("vh")!.startsWith("/") ? { label: p.get("vl") ?? "Ver também", href: p.get("vh")! } : null,
  };
}
