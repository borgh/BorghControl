import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckSquare, Loader2, Tags, X } from "lucide-react";
import { toast } from "sonner";
import { GRUPO_LABEL, GRUPOS_ORCAMENTO } from "@shared/orcamento";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

/** Estado da seleção múltipla de lançamentos numa lista */
export function useSelecao(resetKey: unknown) {
  const [ativo, setAtivo] = useState(false);
  const [ids, setIds] = useState<Set<number>>(new Set());
  // Trocar de filtro limpa a seleção (evita alterar itens que não estão mais na tela)
  useEffect(() => { setIds(new Set()); }, [resetKey]);
  const toggle = (id: number) => setIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const setTodos = (lista: number[]) => setIds(new Set(lista));
  const sair = () => { setAtivo(false); setIds(new Set()); };
  return { ativo, setAtivo, ids, toggle, setTodos, sair };
}
export type Selecao = ReturnType<typeof useSelecao>;

/** Caixa de seleção mostrada no lugar da bolinha de cor quando o modo seleção está ativo */
export function CaixaSelecao({ marcado }: { marcado: boolean }) {
  return (
    <span className={`mt-0.5 h-4 w-4 shrink-0 rounded border flex items-center justify-center transition-colors ${marcado ? "bg-primary border-primary" : "border-muted-foreground/50 bg-background"}`}>
      {marcado && <svg viewBox="0 0 12 12" className="h-3 w-3 text-primary-foreground"><path d="M2.5 6.2 5 8.6l4.6-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </span>
  );
}

/** Botão "Selecionar" do cabeçalho */
export function BotaoSelecionar({ selecao }: { selecao: Selecao }) {
  return selecao.ativo
    ? <Button size="sm" variant="outline" className="gap-2" onClick={selecao.sair}><X className="h-4 w-4" /> Cancelar seleção</Button>
    : <Button size="sm" variant="outline" className="gap-2" onClick={() => selecao.setAtivo(true)}><CheckSquare className="h-4 w-4" /> Selecionar</Button>;
}

/**
 * Barra fixa com a seleção atual e a ação "Alterar selecionadas" (categoria e/ou grupo 50-30-20).
 */
export function BarraSelecao({ selecao, itens, tipo }: { selecao: Selecao; itens: any[]; tipo: "despesa" | "receita" }) {
  const [dialogo, setDialogo] = useState(false);
  const [categoria, setCategoria] = useState("manter");
  const [grupo, setGrupo] = useState("manter");
  const { data: cats } = trpc.categorias.list.useQuery({ tipo });
  const bulk = trpc.transacoes.bulkUpdate.useMutation({
    onSuccess: (r) => { toast.success(`${r.atualizados} lançamento(s) atualizado(s)!`); setDialogo(false); selecao.sair(); },
    onError: (e) => toast.error(e.message),
  });
  useEffect(() => { if (dialogo) { setCategoria("manter"); setGrupo("manter"); } }, [dialogo]);

  if (!selecao.ativo) return null;
  const visiveis = itens.map((i) => i.id as number);
  const selecionados = itens.filter((i) => selecao.ids.has(i.id));
  const total = selecionados.reduce((s, i) => s + Number(i.valor), 0);
  const todosMarcados = visiveis.length > 0 && visiveis.every((id) => selecao.ids.has(id));
  const nada = categoria === "manter" && grupo === "manter";

  const aplicar = () => {
    bulk.mutate({
      ids: selecionados.map((i) => i.id),
      categoriaId: categoria === "manter" ? undefined : categoria === "none" ? null : Number(categoria),
      grupoOrcamento: grupo === "manter" ? undefined : grupo === "herdar" ? null : (grupo as any),
    });
  };

  return (
    <>
      <div className="sticky bottom-20 md:bottom-4 z-30 flex flex-wrap items-center gap-2 rounded-xl border bg-background/95 backdrop-blur px-3 py-2.5 shadow-lg">
        <div className="flex-1 min-w-0 text-sm">
          <strong>{selecionados.length}</strong> selecionada{selecionados.length === 1 ? "" : "s"}
          {selecionados.length > 0 && <span className="text-muted-foreground"> · {fmt(total)}</span>}
        </div>
        <Button size="sm" variant="ghost" className="h-8" onClick={() => todosMarcados ? selecao.setTodos([]) : selecao.setTodos(visiveis)}>
          {todosMarcados ? "Desmarcar todas" : `Marcar todas (${visiveis.length})`}
        </Button>
        <Button size="sm" className="h-8 gap-1.5" disabled={selecionados.length === 0} onClick={() => setDialogo(true)}>
          <Tags className="h-3.5 w-3.5" /> Alterar selecionadas
        </Button>
      </div>

      <Dialog open={dialogo} onOpenChange={setDialogo}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar {selecionados.length} lançamento{selecionados.length === 1 ? "" : "s"}</DialogTitle>
            <DialogDescription>Só os campos escolhidos são alterados; o resto fica como está.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="manter">Não alterar</SelectItem>
                  <SelectItem value="none">Sem categoria</SelectItem>
                  {(cats ?? []).map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {tipo === "despesa" && (
              <div className="space-y-1.5">
                <Label>Grupo no orçamento (50-30-20)</Label>
                <Select value={grupo} onValueChange={setGrupo}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manter">Não alterar</SelectItem>
                    <SelectItem value="herdar">Igual à categoria de cada conta</SelectItem>
                    {GRUPOS_ORCAMENTO.map((g) => <SelectItem key={g} value={g}>{GRUPO_LABEL[g]}</SelectItem>)}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">Vale só para as contas selecionadas. Para mudar todas as contas de uma categoria, altere o grupo da categoria em Categorias.</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setDialogo(false)}>Cancelar</Button>
              <Button disabled={nada || bulk.isPending} onClick={aplicar} className="gap-2">
                {bulk.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Aplicar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
