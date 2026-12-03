import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AvisosTerminoContratos from "@/components/AvisosTerminoContratos";
import LembreteSalarioBanner from "@/components/LembreteSalarioBanner";
import MetaFinanceiraCard from "@/components/MetaFinanceiraCard";
import FluxoCaixaCard from "@/components/FluxoCaixaCard";
import ScoreSaudeCard from "@/components/ScoreSaudeCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { TrendingDown, TrendingUp, AlertCircle, DollarSign, Calendar, ArrowUpRight, ArrowDownRight, AlertTriangle, Clock, PiggyBank, Sparkles, Info } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip as UiTooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TransacaoDetalheModal } from "./TransacaoDetalheModal";
import { TransacaoModal } from "./TransacaoModal";
import { drillHref } from "@/lib/drill";

const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const MESES_FULL = ["","Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

function StatCard({ title, value, icon: Icon, color, sub, trend, href, extra }: any) {
  const [, navigate] = useLocation();
  const handleClick = () => {
    if (!href) return;
    // navigate do wouter suporta query strings e dispara useSearch corretamente
    navigate(href);
  };
  const inner = (
    <Card
      className={`relative overflow-hidden${href ? ' cursor-pointer hover:shadow-md transition-shadow' : ''}`}
      onClick={href ? handleClick : undefined}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className="text-lg sm:text-2xl font-bold tracking-tight tabular-nums">{value}</p>
            {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
          </div>
          <div className={`h-8 w-8 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {fmt(Math.abs(trend))} saldo do mês
          </div>
        )}
        {extra && (
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-2 text-[11px]">
            {extra.map((e: any) => (
              <button key={e.label} type="button" className="text-primary underline-offset-2 hover:underline"
                onClick={(ev) => { ev.stopPropagation(); navigate(e.href); }}>{e.label}</button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
  return inner;
}

function VencimentoLista({
  items,
  tipo,
  atraso = false,
  onItemClick,
}: {
  items: any[];
  tipo: "despesa" | "receita";
  atraso?: boolean;
  onItemClick: (item: any) => void;
}) {
  const isDespesa = tipo === "despesa";
  const defaultColor = isDespesa ? "#ef4444" : "#10b981";

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-3">
        {atraso ? "Nenhum lançamento em atraso" : "Nenhum vencimento nos próximos 7 dias"}
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {items.map((v: any) => (
        <div
          key={v.id}
          onClick={() => onItemClick({ ...v, tipo })}
          className={`flex items-center justify-between py-2 px-3 rounded-lg transition-colors cursor-pointer ${
            atraso
              ? "bg-red-50/80 hover:bg-red-100 border border-red-100"
              : "bg-muted/50 hover:bg-muted"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-2 w-2 rounded-full shrink-0"
              style={{ background: v.categoriaCor ?? defaultColor }}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{v.descricao}</p>
              <p className="text-xs text-muted-foreground">
                {v.categoriaNome ?? "Sem categoria"}
                {atraso
                  ? ` · ${MESES_FULL[v.mes]}/${v.ano} · Dia ${v.diaVencimento}`
                  : ` · Dia ${v.diaVencimento}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-sm font-semibold ${
              atraso ? "text-red-700" : isDespesa ? "text-red-600" : "text-emerald-600"
            }`}>
              {fmt(Number(v.valor))}
            </span>
            {atraso ? (
              <Badge className="text-xs bg-red-100 text-red-700 border border-red-300 hover:bg-red-100">
                Atrasado
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs">Pendente</Badge>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const COLORS = ["#10b981","#3b82f6","#f59e0b","#ef4444","#8b5cf6","#06b6d4","#f97316","#84cc16"];

export default function Dashboard() {
  const hoje = new Date();
  const [mesFiltro, setMesFiltro] = useState<number>(() => hoje.getMonth() + 1);
  const [anoFiltro, setAnoFiltro] = useState<number>(() => hoje.getFullYear());

  const { data: stats, isLoading, refetch } = trpc.relatorios.dashboard.useQuery({ mes: mesFiltro, ano: anoFiltro });
  const utils = trpc.useUtils();
  const [, navigate] = useLocation();

  const [detalheItem, setDetalheItem] = useState<any>(null);
  const [editItem, setEditItem] = useState<any>(null);
  const [editModal, setEditModal] = useState(false);

  const handleRefresh = () => {
    utils.transacoes.list.invalidate();
    utils.relatorios.dashboard.invalidate();
    refetch();
  };

  if (isLoading) return (
    <div className="space-y-4 sm:space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    </div>
  );

  const rm = stats?.resumoMensal;
  const anuais = (stats?.anuais ?? []).map((m: any) => ({ ...m, nome: MESES[m.mes - 1] }));
  const categorias = (stats?.despesasPorCategoria ?? []).map((c: any) => ({
    ...c,
    total: Number(c.total),
    categoriaNome: c.categoriaNome ?? "Sem categoria",
  })).filter((c: any) => c.total > 0);
  const vencimentosDespesas = stats?.proximosVencimentosDespesas ?? [];
  const vencimentosReceitas = stats?.proximosVencimentosReceitas ?? [];
  const atrasoDespesas = stats?.atrasoDespesas ?? [];
  const atrasoReceitas = stats?.atrasoReceitas ?? [];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Dashboard</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {mesFiltro === 0 ? `Ano ${anoFiltro} — Todos os meses` : `${MESES_FULL[mesFiltro]} ${anoFiltro} — Visão geral financeira`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={String(mesFiltro)} onValueChange={(v) => setMesFiltro(Number(v))}>
            <SelectTrigger className="w-[160px] h-8 text-sm">
              <SelectValue placeholder="Mês" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Todos os meses</SelectItem>
              {MESES_FULL.slice(1).map((nome, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>{nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(anoFiltro)} onValueChange={(v) => setAnoFiltro(Number(v))}>
            <SelectTrigger className="w-[90px] h-8 text-sm">
              <SelectValue placeholder="Ano" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 5 }, (_, i) => hoje.getFullYear() - 2 + i).map((ano) => (
                <SelectItem key={ano} value={String(ano)}>{ano}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Dia do salário: separar a poupança (Investir X%) */}
      <LembreteSalarioBanner />

      {/* Contratos que terminam em breve */}
      <AvisosTerminoContratos />

      {/* Cards */}
      {(() => {
        const totalAtraso = rm?.totalAtraso ?? 0;
        const totalPendenteReal = (rm?.totalPendente ?? 0) - totalAtraso;
        const totalPendenteReceitas = (rm as any)?.totalPendenteReceitas ?? 0;
        // Saldo Pendente do MÊS/ANO selecionado no filtro do dashboard
        const saldoPendenteMes = totalPendenteReceitas - totalPendenteReal;
        // Saldo Pendente GERAL: todos os lançamentos pendentes, de qualquer mês/ano
        // (atrasados + a vencer), independente do filtro selecionado
        const totalPendenteDespesasGeral = (stats as any)?.totalPendenteDespesasGeral ?? 0;
        const totalPendenteReceitasGeral = (stats as any)?.totalPendenteReceitasGeral ?? 0;
        const saldoPendente = totalPendenteReceitasGeral - totalPendenteDespesasGeral;
        const totalInvestido = (stats as any)?.totalInvestido ?? 0;
        const contInvestidos = (stats as any)?.contInvestidos ?? 0;
        const hasAtraso = totalAtraso > 0;
        // Usa dados do backend para despesas que vencem em até 3 dias
        const venceEmBreve = stats?.venceEmBreve ?? [];
        const hasVenceEmBreve = venceEmBreve.length > 0;
        const colCount = 5 + (hasAtraso ? 1 : 0) + (hasVenceEmBreve ? 1 : 0);
        // Detalhe dos cards: mesmos critérios (competência) usados nos números
        const periodo = mesFiltro === 0 ? String(anoFiltro) : `${MESES_FULL[mesFiltro]}/${anoFiltro}`;
        const per = { mes: mesFiltro, ano: anoFiltro };
        const gridClass = `grid gap-2 sm:gap-4 grid-cols-2 lg:grid-cols-${colCount}`;
        return (
          <>
          <div className={gridClass}>
            <StatCard title={mesFiltro === 0 ? "Receitas do Ano" : "Receitas do Mês"} value={fmt(rm?.totalReceitas ?? 0)} icon={TrendingUp} color="bg-emerald-500" href={drillHref("/receitas", { ...per, titulo: `Receitas · ${periodo}` })} />
            <StatCard title={mesFiltro === 0 ? "Despesas do Ano" : "Despesas do Mês"} value={fmt(rm?.totalDespesas ?? 0)} icon={TrendingDown} color="bg-red-500" href={drillHref("/despesas", { ...per, titulo: `Despesas · ${periodo}` })} />
            <StatCard title={mesFiltro === 0 ? "Saldo do Ano" : "Saldo do Mês"} value={fmt(rm?.saldo ?? 0)} icon={DollarSign} color={(rm?.saldo ?? 0) >= 0 ? "bg-primary" : "bg-orange-500"} trend={rm?.saldo}
              extra={[{ label: "Ver receitas", href: drillHref("/receitas", { ...per, titulo: `Receitas · ${periodo}` }) }, { label: "Ver despesas", href: drillHref("/despesas", { ...per, titulo: `Despesas · ${periodo}` }) }]} />
            <StatCard title="Pendentes a Pagar" value={fmt(totalPendenteReal)} icon={AlertCircle} color="bg-amber-500" sub={`${stats?.contadores?.pendentes ?? 0} lançamentos`} href={drillHref("/despesas", { ...per, status: "pendente", titulo: `Pendentes a pagar · ${periodo}` })} />
            <StatCard title="Pendentes a Receber" value={fmt(totalPendenteReceitas)} icon={TrendingUp} color="bg-teal-500" sub={`${(stats?.contadores as any)?.pendentesReceitas ?? 0} lançamentos`} href={drillHref("/receitas", { ...per, status: "pendente_total", titulo: `Pendentes a receber · ${periodo}` })} />
            <StatCard title="Total Investido" value={fmt(totalInvestido)} icon={PiggyBank} color="bg-violet-500" sub={`${contInvestidos} receita${contInvestidos !== 1 ? 's' : ''} investida${contInvestidos !== 1 ? 's' : ''}`} href={drillHref("/receitas", { ...per, inv: true, titulo: `Receitas investidas · ${periodo}` })} />
            {hasAtraso && (
              <StatCard title="Em Atraso" value={fmt(totalAtraso)} icon={AlertTriangle} color="bg-red-600" sub="despesas vencidas" href={drillHref("/despesas", { ...per, status: "em_atraso", titulo: `Despesas em atraso · ${periodo}` })} />
            )}
            {hasVenceEmBreve && (
              <StatCard title="Vence em Breve" value={String(venceEmBreve.length)} icon={Clock} color="bg-orange-500" sub="próximos 3 dias" href={drillHref("/despesas", { status: "vence_em_breve", titulo: "Despesas que vencem nos próximos 3 dias" })} />
            )}
          </div>

          {/* Meta Financeira — regra 50-30-20 (real × meta por grupo) */}
          <MetaFinanceiraCard mes={mesFiltro} ano={anoFiltro} />

          {/* Card de Saldo Pendente — discrepância entre a receber e a pagar (GERAL, todos os meses) */}
          <Card className={`border-2 transition-colors ${
            saldoPendente > 0 ? "border-emerald-200 bg-emerald-50/40" :
            saldoPendente < 0 ? "border-red-200 bg-red-50/40" :
            "border-border"
          }`}>
            <CardContent className="p-4 sm:p-5">
              {/* Linha superior: ícone + título + valor */}
              <div className="flex items-center gap-3 mb-4">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                  saldoPendente > 0 ? "bg-emerald-500" : saldoPendente < 0 ? "bg-red-500" : "bg-muted"
                }`}>
                  {saldoPendente >= 0
                    ? <ArrowUpRight className="h-5 w-5 text-white" />
                    : <ArrowDownRight className="h-5 w-5 text-white" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Saldo Pendente</p>
                    <UiTooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="text-muted-foreground/60 hover:text-muted-foreground shrink-0">
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-64 text-xs">
                        Considera tudo que está pendente <strong>até o mês/ano selecionado no filtro</strong> — atrasados de qualquer época + o que vence dentro do próprio mês filtrado. Não inclui lançamentos de meses futuros além do filtro.
                      </TooltipContent>
                    </UiTooltip>
                  </div>
                  <p className={`text-xl sm:text-2xl font-bold tabular-nums ${
                    saldoPendente > 0 ? "text-emerald-700" : saldoPendente < 0 ? "text-red-600" : "text-foreground"
                  }`}>
                    {saldoPendente >= 0 ? "+" : ""}{fmt(saldoPendente)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {saldoPendente > 0
                      ? "Você tem mais a receber do que a pagar"
                      : saldoPendente < 0
                      ? "Você tem mais a pagar do que a receber"
                      : "Receber e pagar estão equilibrados"}
                    {" "}· até {mesFiltro === 0 ? anoFiltro : `${MESES[mesFiltro - 1]}/${anoFiltro}`} (atrasado + a vencer)
                  </p>
                </div>
                {/* Saldo Pendente apenas do mês/ano selecionado no filtro */}
                <div className="text-right shrink-0 pl-3 border-l">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                    {mesFiltro === 0 ? `Só ${anoFiltro}` : `Só ${MESES[mesFiltro - 1]}/${anoFiltro}`}
                  </p>
                  <p className={`text-sm sm:text-base font-bold tabular-nums ${
                    saldoPendenteMes > 0 ? "text-emerald-700" : saldoPendenteMes < 0 ? "text-red-600" : "text-foreground"
                  }`}>
                    {saldoPendenteMes >= 0 ? "+" : ""}{fmt(saldoPendenteMes)}
                  </p>
                  <div className="flex justify-end gap-2 mt-0.5 text-[10px]">
                    <button type="button" className="text-teal-700 hover:underline" onClick={() => navigate(drillHref("/receitas", { ...per, status: "pendente_total", titulo: `A receber · só ${periodo}` }))}>receber</button>
                    <button type="button" className="text-amber-700 hover:underline" onClick={() => navigate(drillHref("/despesas", { ...per, status: "pendente_total", titulo: `A pagar · só ${periodo}` }))}>pagar</button>
                  </div>
                </div>
              </div>
              {/* Linha inferior: equação A Receber − A Pagar = Saldo (geral) */}
              <div className="grid grid-cols-3 gap-2 border-t pt-3">
                <div className="text-center cursor-pointer rounded-lg hover:bg-muted/60 transition-colors py-1" role="button" title="Ver as receitas pendentes que compõem este valor"
                  onClick={() => navigate(drillHref("/receitas", { ...per, ate: true, status: "pendente_total", titulo: `A receber · pendentes até ${periodo}` }))}>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">A Receber</p>
                  <p className="font-semibold text-teal-700 tabular-nums text-sm sm:text-base">{fmt(totalPendenteReceitasGeral)}</p>
                </div>
                <div className="text-center cursor-pointer rounded-lg hover:bg-muted/60 transition-colors py-1" role="button" title="Ver as despesas pendentes que compõem este valor"
                  onClick={() => navigate(drillHref("/despesas", { ...per, ate: true, status: "pendente_total", titulo: `A pagar · pendentes até ${periodo}` }))}>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">A Pagar</p>
                  <p className="font-semibold text-amber-700 tabular-nums text-sm sm:text-base">{fmt(totalPendenteDespesasGeral)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Discrepância</p>
                  <p className={`font-bold tabular-nums text-sm sm:text-base ${
                    saldoPendente > 0 ? "text-emerald-700" : saldoPendente < 0 ? "text-red-600" : "text-foreground"
                  }`}>{saldoPendente >= 0 ? "+" : ""}{fmt(saldoPendente)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          </>
        );
      })()}

      {/* Fluxo de caixa (Realizado × Projetado) + Score de saúde financeira */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2"><FluxoCaixaCard mes={mesFiltro} ano={anoFiltro} /></div>
        <ScoreSaudeCard mes={mesFiltro} ano={anoFiltro} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Receitas × Despesas — {hoje.getFullYear()}</CardTitle>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={anuais} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="nome" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: any) => fmt(v)} />
                <Bar dataKey="receitas" name="Receitas" fill="#10b981" radius={[3,3,0,0]} />
                <Bar dataKey="despesas" name="Despesas" fill="#ef4444" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Despesas por Categoria <span className="text-[10px] font-normal text-muted-foreground">· clique numa fatia</span></CardTitle>
          </CardHeader>
          <CardContent>
            {categorias.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">Sem dados</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={categorias} dataKey="total" nameKey="categoriaNome" cx="50%" cy="50%" outerRadius={75} label={false} style={{ cursor: "pointer" }}
                    onClick={(e: any) => { const id = e?.categoriaId ?? e?.payload?.categoriaId ?? 0; navigate(drillHref("/despesas", { mes: mesFiltro, ano: anoFiltro, cat: id, titulo: `${e?.categoriaNome ?? "Categoria"} · ${mesFiltro === 0 ? anoFiltro : `${MESES_FULL[mesFiltro]}/${anoFiltro}`}` })); }}>
                    {categorias.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any) => fmt(v)} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Próximos vencimentos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-red-500" />
              Despesas Vencendo (7 dias)
              {vencimentosDespesas.length > 0 && (
                <Badge className="ml-1 bg-red-100 text-red-700 border-red-200 text-xs font-semibold">
                  {vencimentosDespesas.length}
                </Badge>
              )}
            </CardTitle>
            <Link href="/despesas">
              <Button variant="ghost" size="sm" className="text-xs h-7">Ver todas</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <VencimentoLista items={vencimentosDespesas} tipo="despesa" onItemClick={setDetalheItem} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-500" />
              Receitas Vencendo (7 dias)
              {vencimentosReceitas.length > 0 && (
                <Badge className="ml-1 bg-emerald-100 text-emerald-700 border-emerald-200 text-xs font-semibold">
                  {vencimentosReceitas.length}
                </Badge>
              )}
            </CardTitle>
            <Link href="/receitas">
              <Button variant="ghost" size="sm" className="text-xs h-7">Ver todas</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <VencimentoLista items={vencimentosReceitas} tipo="receita" onItemClick={setDetalheItem} />
          </CardContent>
        </Card>
      </div>

      {/* Em atraso */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className={atrasoDespesas.length > 0 ? "border-red-200" : ""}>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className={`h-4 w-4 ${atrasoDespesas.length > 0 ? "text-red-600" : "text-muted-foreground"}`} />
              Despesas em Atraso
              {atrasoDespesas.length > 0 && (
                <Badge className="ml-1 bg-red-600 text-white border-red-600 text-xs font-semibold">
                  {atrasoDespesas.length}
                </Badge>
              )}
            </CardTitle>
            <Link href="/despesas">
              <Button variant="ghost" size="sm" className="text-xs h-7">Ver todas</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <VencimentoLista items={atrasoDespesas} tipo="despesa" atraso onItemClick={setDetalheItem} />
          </CardContent>
        </Card>

        <Card className={atrasoReceitas.length > 0 ? "border-orange-200" : ""}>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className={`h-4 w-4 ${atrasoReceitas.length > 0 ? "text-orange-500" : "text-muted-foreground"}`} />
              Receitas em Atraso
              {atrasoReceitas.length > 0 && (
                <Badge className="ml-1 bg-orange-500 text-white border-orange-500 text-xs font-semibold">
                  {atrasoReceitas.length}
                </Badge>
              )}
            </CardTitle>
            <Link href="/receitas">
              <Button variant="ghost" size="sm" className="text-xs h-7">Ver todas</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <VencimentoLista items={atrasoReceitas} tipo="receita" atraso onItemClick={setDetalheItem} />
          </CardContent>
        </Card>
      </div>

      {/* Modal de detalhe */}
      <TransacaoDetalheModal
        open={detalheItem !== null}
        item={detalheItem}
        onClose={() => setDetalheItem(null)}
        onEdit={(it) => { setEditItem(it); setEditModal(true); }}
        onRefresh={handleRefresh}
      />

      {/* Modal de edição */}
      <TransacaoModal
        open={editModal}
        onClose={() => { setEditModal(false); setEditItem(null); }}
        tipo={editItem?.tipo ?? "despesa"}
        editItem={editItem}
        onSuccess={handleRefresh}
      />
    </div>
  );
}
