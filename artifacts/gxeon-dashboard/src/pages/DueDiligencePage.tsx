import { useState } from "react";
import { Activity, AlertTriangle, ArrowRight, BadgeCheck, FileSearch, LockKeyhole, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ApiResult = { success?: boolean; code?: string; message?: string; readiness?: string; blockers?: string[]; execution_id?: string; trust_score?: number; [key: string]: unknown };

const initialPayload = JSON.stringify({
  target_name: "ACME-CLOUD",
  target_type: "startup",
  providers: ["github", "railway", "supabase"],
}, null, 2);

export default function DueDiligencePage() {
  const [apiKey, setApiKey] = useState("");
  const [payload, setPayload] = useState(initialPayload);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runAnalysis() {
    setError("");
    setResult(null);
    let parsed: unknown;
    try { parsed = JSON.parse(payload); }
    catch { setError("O JSON da solicitação está inválido."); return; }
    if (!apiKey.trim()) { setError("Informe uma API Key de ambiente autorizado."); return; }
    setLoading(true);
    try {
      const response = await fetch("/api/v1/due-diligence/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}`, "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(parsed),
      });
      const data = await response.json().catch(() => ({}));
      setResult(data);
      if (!response.ok) setError(data.message || data.code || `A API respondeu HTTP ${response.status}.`);
    } catch {
      setError("Não foi possível alcançar a API GXEON. Verifique o backend e tente novamente.");
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge className="border-amber-300/30 bg-amber-400/10 text-amber-100">GXEON · Product Preview</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">Infrastructure Due Diligence</h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">Avaliação independente de infraestrutura, operação, segurança e governança — com pontuação liberada somente quando sustentada por evidências verificáveis.</p>
        </div>
        <Badge variant="outline" className="border-amber-300/30 text-amber-100">MVP · PREVIEW ONLY</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-amber-300/15 bg-black/30"><CardHeader className="pb-2"><CardDescription className="flex items-center gap-2"><Activity className="h-4 w-4"/> Analyzer</CardDescription><CardTitle className="text-xl">Not activated</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Scoring bloqueado até conectar os adaptadores e a fonte de evidência.</CardContent></Card>
        <Card className="border-amber-300/15 bg-black/30"><CardHeader className="pb-2"><CardDescription className="flex items-center gap-2"><DatabaseIcon/> Persistence</CardDescription><CardTitle className="text-xl">Not reconciled</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Nenhuma execução ou recibo fictício será criado pelo painel.</CardContent></Card>
        <Card className="border-amber-300/15 bg-black/30"><CardHeader className="pb-2"><CardDescription className="flex items-center gap-2"><LockKeyhole className="h-4 w-4"/> Billing</CardDescription><CardTitle className="text-xl">Disabled</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Sem checkout ou cobrança até a reconciliação financeira G0.7.1.</CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-white/10 bg-black/35">
          <CardHeader><CardTitle className="flex items-center gap-2"><FileSearch className="h-5 w-5 text-amber-200"/> Nova análise</CardTitle><CardDescription>Contrato de entrada da Due Diligence API. O envio só será executado quando o backend estiver habilitado.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="dd-api-key">API Key</Label><Input id="dd-api-key" type="password" autoComplete="off" placeholder="Bearer gx_…" value={apiKey} onChange={(e)=>setApiKey(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="dd-payload">Request JSON</Label><Textarea id="dd-payload" value={payload} onChange={(e)=>setPayload(e.target.value)} className="min-h-56 font-mono text-xs" /></div>
            {error && <div role="alert" className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100"><AlertTriangle className="mr-2 inline h-4 w-4"/>{error}</div>}
            <Button onClick={runAnalysis} disabled={loading} className="w-full bg-amber-300 text-black hover:bg-amber-200">{loading ? "Validando…" : "Enviar análise"} <ArrowRight className="ml-2 h-4 w-4"/></Button>
            <p className="text-xs text-muted-foreground">A chave é mantida somente no estado desta tela e não é salva no navegador.</p>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-black/35">
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-amber-200"/> Resultado e evidências</CardTitle><CardDescription>Scores não são estimados nem preenchidos com valores demonstrativos.</CardDescription></CardHeader>
          <CardContent>
            {result ? <pre className="max-h-[440px] overflow-auto rounded-lg border border-white/10 bg-black/50 p-4 text-xs text-emerald-100">{JSON.stringify(result, null, 2)}</pre> : <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-white/15 p-6 text-center"><div><BadgeCheck className="mx-auto mb-3 h-8 w-8 text-stone-500"/><p className="font-medium">Aguardando execução verificável</p><p className="mt-2 text-sm text-muted-foreground">Execution ID, evidence ID, receipt ID e Trust Score só aparecerão após integração real e persistência confirmada.</p></div></div>}
          </CardContent>
        </Card>
      </div>
      <Card className="border-amber-300/20 bg-amber-400/[0.04]">
        <CardHeader><CardTitle className="text-base">Gate de ativação</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm md:grid-cols-2">
          {["Fonte financeira canônica G0.7.1 definida","Contrato execution → evidence reconciliado","Adaptadores GitHub, Railway e Supabase validados","Persistência e idempotência duráveis testadas","API Key com escopo, rate limit e rotação","Cobrança e recibo conectados ao ledger canônico"].map((item)=><div key={item} className="flex items-start gap-2 text-muted-foreground"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"/>{item}</div>)}
        </CardContent>
      </Card>
    </div>
  );
}

function DatabaseIcon() { return <Activity className="h-4 w-4"/>; }
