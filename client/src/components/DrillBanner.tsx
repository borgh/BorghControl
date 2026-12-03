import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Filter, X } from "lucide-react";
import type { Drill } from "@/lib/drill";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

/**
 * Faixa exibida quando a tela foi aberta a partir de um card do Dashboard:
 * diz o que está filtrado e mostra o total listado (para conferir com o número do card).
 */
export default function DrillBanner({ drill, path, count, total }: { drill: Drill; path: string; count: number; total: number }) {
  const [, navigate] = useLocation();
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3">
      <Filter className="h-4 w-4 text-primary shrink-0 hidden sm:block" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">{drill.titulo}</p>
        <p className="text-xs text-muted-foreground">
          Lançamentos que compõem o valor do Dashboard · {count} {count === 1 ? "lançamento" : "lançamentos"} · total <strong className="text-foreground tabular-nums">{fmt(total)}</strong>
        </p>
      </div>
      {drill.ver && (
        <Button size="sm" variant="secondary" className="h-8 shrink-0" onClick={() => navigate(drill.ver!.href)}>{drill.ver.label}</Button>
      )}
      <Button size="sm" variant="outline" className="h-8 gap-1.5 shrink-0" onClick={() => navigate(path)}>
        <X className="h-3.5 w-3.5" /> Limpar filtro
      </Button>
    </div>
  );
}
