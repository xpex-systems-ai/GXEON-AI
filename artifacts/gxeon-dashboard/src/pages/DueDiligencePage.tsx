import { useState } from "react";
import { Activity, AlertTriangle, ArrowRight, BadgeCheck, FileSearch, LockKeyhole, ShieldCheck, Database, ReceiptText, Wallet, ListChecks, CircleDollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ApiResult = { success?: boolean; code?: string; message?: string; readiness?: string; blockers?: string[]; execution_id?: string; trust_score?: number; [key: string]: unknown };

const initialPayload = JSON.stringify({
  target_name: "TARGET-TO-BE-CONFIGURED",
  target_type: "startup",
  providers: ["github", "railway", "supabase"],
  github: { repository: "owner/repository" },
  railway: { project_id: "project-id", environment_id: "environment-id" },
  supabase: { project_ref: "project-ref" },
  api_url: "https://api.example.com"
}, null, 2);

const metrics = [
  { label: "Executions", icon: Activity, value: "—", detail: "Registry Gxeon não conectado" },
  { label: "Evidence", icon: Database, value: "—", detail: "Persistência ainda bloqueada" },
  { label: "Receipts", icon: ReceiptText, value: "—", detail: "Sem leitura financeira no painel" },
  { label: "Settlements", icon: Wallet, value: "—", detail: "Conciliação pendente" },
  { label: "Revenue", icon: CircleDollarSign, value: "—", detail: "Sem receita verificada vinculada" },
  { label: "Failed analyses", icon: ListChecks, value: "—", detail: "Métrica indisponível até persistência" },
];

export default function DueDiligencePage() {
  const [apiKey, setApiKey] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState((import.meta.env.VITE_GXEON_API_BASE_URL as string | undefined) || window.location.origin);
  const [payload, setPayload] = useState(initialPayload);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [result, setResult] = useState<ApiResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runAnalysis() {
    setError("");
    setResult(null);
    let parsed: unknown;
    try { parsed = JSON.parse(payload); }
    catch { setError("O JSON da solicitação está inválido."); return; }
    if (!apiBaseUrl.trim() || !apiBaseUrl.trim().startsWith("https://")) { setError("Configure a URL HTTPS do serviço de API antes de enviar."); return; }
    if (!apiKey.trim()) { setError("Informe uma API Key de ambiente autorizado."); return; }
    setLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl.trim().replace(/\/$/, "")}/api/v1/due-diligence/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}`, "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(parsed),
      });
      const data = await response.json().catch(() => ({}));
      setResult(data);
      if (!response.ok) setError(data.message || data.code || `A API respondeu HTTP ${response.status}.`);
    } catch {
      setError("Não foi possível alcançar a API GXEON. Verifique domínio, CORS e backend.");
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge className="border-amber-300/30 bg-amber-400/10 text-amber-100">GXEON · Product Preview</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">Infrastructure Due Diligence</h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">Avaliação de infraestrutura, operação, segurança e governança — com pontuação liberada somente quando sustentada por evidências verificáveis.</p>
        </div>
        <Badge variant="outline" className="border-amber-300/30 text-amber-100">MVP · PREVIEW ONLY</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-amber-300/15 bg-black/30"><CardHeader className="pb-2"><CardDescription className="flex items-center gap-2"><Activity className="h-4 w-4"/> Analyzer</CardDescription><CardTitle className="text-xl">Not activated</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Scoring bloqueado até os adaptadores e a autorização por cliente estarem validados.</CardContent></Card>
        <Card className="border-amber-300/15 bg-black/30"><CardHeader className="pb-2"><CardDescription className="flex items-center gap-2"><Database className="h-4 w-4"/> Persistence</CardDescription><CardTitle className="text-xl">Not reconciled</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Execuções e evidências não serão simuladas no painel.</CardContent></Card>
        <Card className="border-amber-300/15 bg-black/30"><CardHeader className="pb-2"><CardDescription className="flex items-center gap-2"><LockKeyhole className="h-4 w-4"/> Billing</CardDescription><CardTitle className="text-xl">Disabled</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Sem checkout ou cobrança até pagamento, recibo e liquidação estarem ligados.</CardContent></Card>
      </div>

      <section className="space-y-3">
        <div><h2 className="text-lg font-semibold">Executive metrics</h2><p className="text-sm text-muted-foreground">Indicadores aguardam conexão com os registros canônicos. Traços (—) significam não medido, não zero.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => { const Icon = metric.icon; return <Card key={metric.label} className="border-white/10 bg-black/30"><CardContent className="flex items-start justify-between gap-3 p-4"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">{metric.label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{metric.value}</p><p className="mt-1 text-xs text-muted-foreground">{metric.detail}</p></div><Icon className="h-5 w-5 text-amber-200"/></CardContent></Card>; })}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-white/10 bg-black/35">
          <CardHeader><CardTitle className="flex items-center gap-2"><FileSearch className="h-5 w-5 text-amber-200"/> Nova análise</CardTitle><CardDescription>Entrada dos alvos e provedores. O backend permanece fail-closed até os gates de segurança e persistência passarem.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="dd-api-url">API Base URL (HTTPS)</Label><Input id="dd-api-url" placeholder="https://api-segura-da-gxeon.example" value={apiBaseUrl} onChange={(e)=>setApiBaseUrl(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="dd-api-key">API Key</Label><Input id="dd-api-key" type="password" autoComplete="off" placeholder="gx_…" value={apiKey} onChange={(e)=>setApiKey(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="dd-payload">Request JSON</Label><Textarea id="dd-payload" value={payload} onChange={(e)=>{setPayload(e.target.value);setIdempotencyKey(crypto.randomUUID());}} className="min-h-64 font-mono text-xs" /></div>
            {error && <div role="alert" className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100"><AlertTriangle className="mr-2 inline h-4 w-4"/>{error}</div>}
            <Button onClick={runAnalysis} disabled={loading} className="w-full bg-amber-300 text-black hover:bg-amber-200">{loading ? "Validando…" : "Enviar análise"} <ArrowRight className="ml-2 h-4 w-4"/></Button>
            <p className="text-xs text-muted-foreground">A chave fica apenas no estado desta tela. A mesma chave de idempotência é mantida enquanto o JSON não muda.</p>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-black/35">
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-amber-200"/> Resultado e evidências</CardTitle><CardDescription>Scores não são estimados nem preenchidos com valores demonstrativos.</CardDescription></CardHeader>
          <CardContent>
            {result ? <pre className="max-h-[440px] overflow-auto rounded-lg border border-white/10 bg-black/50 p-4 text-xs text-emerald-100">{JSON.stringify(result, null, 2)}</pre> : <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-white/15 p-6 text-center"><div><BadgeCheck className="mx-auto mb-3 h-8 w-8 text-stone-500"/><p className="font-medium">Aguardando execução verificável</p><p className="mt-2 text-sm text-muted-foreground">Execution ID, Evidence ID, Payment ID, Receipt ID e Settlement ID só serão exibidos após persistência e conciliação reais.</p></div></div>}
          </CardContent>
        </Card>
      </div>
      <Card className="border-amber-300/20 bg-amber-400/[0.04]">
        <CardHeader><CardTitle className="text-base">Gate de ativação</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm md:grid-cols-2">
          {["Fonte financeira canônica documentada","Contrato execution → evidence documentado","Adaptadores atuais reutilizados; autorização por cliente pendente","Persistência durável e idempotência aprovadas","RLS e acesso server-to-server aprovados","Payment → Receipt → Settlement conciliado","Build, typecheck, tests e preview aprovados"].map((item)=><div key={item} className="flex items-start gap-2 text-muted-foreground"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"/>{item}</div>)}
        </CardContent>
      </Card>
    </div>
  );
}
