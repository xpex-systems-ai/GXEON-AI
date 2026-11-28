import { useMemo, useState } from "react";
import { Activity, ArrowUpRight, CheckCircle2, CircleHelp, Clock3, Plug, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ApiProbe = { state: "not_checked" | "reachable" | "warning" | "failed"; status?: number; checkedAt?: string; detail?: string };
type ApiDefinition = { id: string; name: string; domain: string; method: "GET"; path: string; console: string; purpose: string; };

const apis: ApiDefinition[] = [
  { id: "due-diligence", name: "Due Diligence API", domain: "Trust & Verification", method: "GET", path: "/api/v1/due-diligence/status", console: "/ops/due-diligence", purpose: "Análise de infraestrutura, evidências e Trust Score." },
  { id: "agent-economy", name: "Agent Economy API", domain: "Agent Economy", method: "GET", path: "/api/agent-economy/status", console: "/ops/agent-economy-console", purpose: "Fontes, candidatos e integração de agentes." },
  { id: "execution", name: "Execution API", domain: "Execution", method: "GET", path: "/api/execution/status", console: "/ops/execution", purpose: "Estado dos fluxos e prévias de execução." },
  { id: "tasks", name: "Task Engine API", domain: "Task Orchestration", method: "GET", path: "/api/tasks/status", console: "/ops/tasks", purpose: "Fila, tarefas e ciclo de aprovação." },
  { id: "ledger", name: "Ledger API", domain: "Financial Operations", method: "GET", path: "/api/ledger/status", console: "/ops/ledger", purpose: "Livro financeiro e prévias de liquidação." },
  { id: "audit-os", name: "Audit OS API", domain: "Audit & Evidence", method: "GET", path: "/api/audit-os/status", console: "/ops/audit-os", purpose: "Catálogo e governança de auditoria." },
  { id: "financial", name: "Financial API", domain: "Financial Operations", method: "GET", path: "/api/v1/financial/health", console: "/ops/ledger", purpose: "Health do módulo financeiro." },
  { id: "home-agents", name: "Home Agents API", domain: "Agent Runtime", method: "GET", path: "/api/agents/home-center/status", console: "/ops/agent-conectou", purpose: "Registro e permissões dos agentes." },
];

const emptyProbe = (): ApiProbe => ({ state: "not_checked" });

export default function ApiCommandCenterPage() {
  const [baseUrl, setBaseUrl] = useState((import.meta.env.VITE_GXEON_API_BASE_URL as string | undefined) || window.location.origin);
  const [probes, setProbes] = useState<Record<string, ApiProbe>>({});
  const [loading, setLoading] = useState(false);
  const [lastRun, setLastRun] = useState<string | null>(null);

  const summary = useMemo(() => {
    const values = apis.map((api) => probes[api.id] ?? emptyProbe());
    return {
      reachable: values.filter((probe) => probe.state === "reachable").length,
      failed: values.filter((probe) => probe.state === "failed").length,
      warning: values.filter((probe) => probe.state === "warning").length,
      unchecked: values.filter((probe) => probe.state === "not_checked").length,
    };
  }, [probes]);

  async function checkApis() {
    const origin = baseUrl.trim().replace(/\/$/, "");
    if (!origin.startsWith("https://")) {
      setProbes({});
      return;
    }
    setLoading(true);
    const next: Record<string, ApiProbe> = {};
    await Promise.all(apis.map(async (api) => {
      try {
        const response = await fetch(origin + api.path, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        const body = await response.json().catch(() => null);
        const detail = body?.readiness ?? body?.status ?? body?.message ?? body?.code ?? (body ? "JSON response received" : "Response was not JSON");
        next[api.id] = {
          state: response.ok ? (body ? "reachable" : "warning") : "warning",
          status: response.status,
          checkedAt: new Date().toISOString(),
          detail: String(detail),
        };
      } catch (error) {
        next[api.id] = {
          state: "failed",
          checkedAt: new Date().toISOString(),
          detail: error instanceof Error ? error.message : "Network or CORS failure",
        };
      }
    }));
    setProbes(next);
    setLastRun(new Date().toISOString());
    setLoading(false);
  }

  const badgeFor = (probe: ApiProbe) => {
    if (probe.state === "reachable") return <Badge className="border-emerald-400/30 bg-emerald-400/10 text-emerald-200">HTTP {probe.status} · JSON</Badge>;
    if (probe.state === "warning") return <Badge className="border-amber-400/30 bg-amber-400/10 text-amber-100">HTTP {probe.status ?? "?"} · Review</Badge>;
    if (probe.state === "failed") return <Badge variant="destructive">Unavailable</Badge>;
    return <Badge variant="outline">Not checked</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge className="border-amber-300/30 bg-amber-400/10 text-amber-100">GXEON · API GOVERNANCE</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">API Command Center</h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">Painel central de descoberta, health checks e acesso operacional às APIs existentes da Agent Economy. Leituras apenas; nenhuma execução, cobrança ou alteração é disparada daqui.</p>
        </div>
        <Badge variant="outline" className="border-cyan-300/30 text-cyan-100">PREVIEW · READ ONLY</Badge>
      </div>

      <Card className="border-amber-300/20 bg-black/35">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Plug className="h-5 w-5 text-amber-200"/> Conexão do API Gateway</CardTitle>
          <CardDescription>Informe a URL HTTPS do backend existente. A tela não presume domínio, não armazena chaves e consulta somente endpoints GET de status.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <div className="space-y-2">
            <Label htmlFor="gxeon-api-base-url">API Base URL</Label>
            <Input id="gxeon-api-base-url" placeholder="https://seu-backend-preview.vercel.app" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} />
          </div>
          <Button onClick={checkApis} disabled={loading} className="bg-amber-300 text-black hover:bg-amber-200">
            {loading ? <RefreshCw className="mr-2 h-4 w-4 animate-spin"/> : <Activity className="mr-2 h-4 w-4"/>}
            {loading ? "Verificando APIs…" : "Verificar todas as APIs"}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Card className="border-white/10 bg-black/30"><CardContent className="p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">APIs catalogadas</p><p className="mt-2 text-3xl font-semibold tabular-nums">{apis.length}</p></CardContent></Card>
        <Card className="border-white/10 bg-black/30"><CardContent className="p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">Transport OK</p><p className="mt-2 text-3xl font-semibold tabular-nums">{summary.reachable}</p></CardContent></Card>
        <Card className="border-white/10 bg-black/30"><CardContent className="p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">Review / Warning</p><p className="mt-2 text-3xl font-semibold tabular-nums">{summary.warning}</p></CardContent></Card>
        <Card className="border-white/10 bg-black/30"><CardContent className="p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">Unavailable</p><p className="mt-2 text-3xl font-semibold tabular-nums">{summary.failed}</p></CardContent></Card>
        <Card className="border-white/10 bg-black/30"><CardContent className="p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">Not checked</p><p className="mt-2 text-3xl font-semibold tabular-nums">{summary.unchecked}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-semibold">API Registry</h2><p className="text-sm text-muted-foreground">Rotas extraídas dos módulos existentes do monorepo; o resultado do health check é obtido em tempo real quando solicitado.</p></div>
        {lastRun && <p className="text-xs text-muted-foreground">Última verificação: {new Date(lastRun).toLocaleString()}</p>}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {apis.map((api) => {
          const probe = probes[api.id] ?? emptyProbe();
          const Icon = probe.state === "reachable" ? CheckCircle2 : probe.state === "failed" ? XCircle : probe.state === "warning" ? ShieldAlert : CircleHelp;
          return (
            <Card key={api.id} className="border-white/10 bg-black/30">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div><CardDescription>{api.domain}</CardDescription><CardTitle className="mt-1 text-lg">{api.name}</CardTitle></div>
                  <div className="flex items-center gap-2 text-amber-200"><Icon className="h-5 w-5"/>{badgeFor(probe)}</div>
                </div>
                <p className="text-sm text-muted-foreground">{api.purpose}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-xs">
                  <span className="mr-2 text-emerald-300">{api.method}</span>{api.path}
                </div>
                {probe.detail && <p className="text-xs text-muted-foreground">{probe.detail}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={api.console} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-200 hover:text-amber-100">Abrir console <ArrowUpRight className="h-4 w-4"/></Link>
                  {probe.checkedAt && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3 w-3"/>{new Date(probe.checkedAt).toLocaleTimeString()}</span>}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-cyan-300/20 bg-cyan-400/[0.04]">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-cyan-200"/>
          <div><p className="font-semibold text-cyan-100">Governança e limites</p><p className="mt-1 text-muted-foreground">“Transport OK” significa apenas que o endpoint respondeu com HTTP 2xx e JSON. Não comprova autenticação, persistência, segurança, scoring, pagamento ou liquidação. Esses gates permanecem independentes e exigem testes específicos.</p></div>
        </CardContent>
      </Card>
    </div>
  );
}
