import { useState } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Botao, BotaoCopiar, Carregando, Painel, Rotulo, Titulo, Vazio, dt, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import { prepararFollowUp } from "../lib/ia";
import { rascunho } from "../lib/motor";
import { rotuloTipo } from "../lib/tipos";
import type { Call, Lead, Objecao, Produto } from "../lib/tipos";

function Form({ call, lead, produto, objecoes, salvar, voltar, irPara }: { call: Call; lead?: Lead; produto?: Produto; objecoes: Objecao[]; salvar: (p: Partial<Call>) => Promise<unknown>; voltar: () => void; irPara: (t: string) => void }) {
  const [f, setF] = useState(() => {
    const r = rascunho(call, lead, produto);
    const pick = <K extends keyof typeof r>(k: K) => (call[k] || r[k]) as string;
    return {
      resumo: pick("resumo"), dores: pick("dores"), proximo_passo: pick("proximo_passo"), proximo_passo_em: pick("proximo_passo_em"),
      follow_up_whatsapp: pick("follow_up_whatsapp"), follow_up_email: pick("follow_up_email"),
      resultado: call.resultado, motivo_perda: call.motivo_perda ?? "",
    };
  });
  const [ok, setOk] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [gerando, setGerando] = useState(false);
  const gerar = async () => {
    setGerando(true); setErro("");
    try { const resposta = await prepararFollowUp({ lead, produto, objecoes, call, ajustes: f }); setF(atual => ({ ...atual, ...resposta })); setOk(false); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível gerar o rascunho. Seus ajustes continuam aqui."); }
    finally { setGerando(false); }
  };
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setOk(false); };
  const digitos = (lead?.telefone ?? "").replace(/\D/g, "");
  const tel = [10, 11].includes(digitos.length) ? "55" + digitos : /^55\d{10,11}$/.test(digitos) ? digitos : "";
  const wa = `https://wa.me/${tel}?text=${encodeURIComponent(f.follow_up_whatsapp)}`;
  const usadas = [...new Set(call.objecoes_levantadas)];

  return (
    <div>
      <button onClick={voltar} className="mb-2 flex min-h-[44px] items-center gap-1 text-sm text-teal-700"><ArrowLeft className="h-4 w-4" />Voltar</button>
      <Titulo t={`Depois da call: ${lead?.nome ?? "lead"}`} sub={`${produto?.nome ?? ""} · ${dt(call.inicio)}`} />
      <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">O rascunho inicial usa o que foi marcado na call. Você pode revisar com sua OpenAI, com consumo na sua conta. Revise antes de salvar ou enviar.</p>
      <div className="mb-4 flex flex-wrap gap-2"><Botao disabled={gerando} onClick={gerar}>{gerando ? "Preparando..." : "Preparar com IA"}</Botao><Botao v="s" onClick={() => irPara("integracoes")}>Configurar API</Botao></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Painel className="space-y-3">
            <Rotulo t="Resumo"><textarea rows={6} className={inp} value={f.resumo} onChange={(e) => set({ resumo: e.target.value })} /></Rotulo>
            <BotaoCopiar texto={f.resumo} />
            <Rotulo t="Dores, com as palavras do cliente"><textarea rows={2} className={inp} value={f.dores} onChange={(e) => set({ dores: e.target.value })} /></Rotulo>
          </Painel>
          <Painel>
            <h2 className="mb-2 font-semibold">Objeções e como foram respondidas</h2>
            {usadas.length === 0 && <p className="text-sm text-slate-500">Nenhuma objeção nesta call.</p>}
            {usadas.map((t) => <p key={t} className="mb-2 text-sm"><b>{rotuloTipo(t)}:</b> {objecoes.find((o) => o.tipo === t)?.resposta_aprovada ?? "resposta aprovada na base"}</p>)}
          </Painel>
        </div>
        <div className="space-y-4">
          <Painel className="space-y-3">
            <Rotulo t="Próximo passo"><input className={inp} value={f.proximo_passo} onChange={(e) => set({ proximo_passo: e.target.value })} /></Rotulo>
            <Rotulo t="Data do próximo passo"><input type="date" className={inp} value={f.proximo_passo_em} onChange={(e) => set({ proximo_passo_em: e.target.value })} /></Rotulo>
            <Rotulo t="Resultado">
              <select className={inp} value={f.resultado} onChange={(e) => set({ resultado: e.target.value as Call["resultado"] })}>
                <option value="em_aberto">Em aberto</option><option value="ganhou">Ganhou</option><option value="perdeu">Perdeu</option>
              </select>
            </Rotulo>
            {f.resultado === "perdeu" && <Rotulo t="Motivo da perda"><input className={inp} value={f.motivo_perda} onChange={(e) => set({ motivo_perda: e.target.value })} /></Rotulo>}
          </Painel>
          <Painel className="space-y-3">
            <Rotulo t="Mensagem de WhatsApp"><textarea rows={4} className={inp} value={f.follow_up_whatsapp} onChange={(e) => set({ follow_up_whatsapp: e.target.value })} /></Rotulo>
            <div className="flex flex-wrap gap-2">
              <BotaoCopiar texto={f.follow_up_whatsapp} />
              {!!tel && !lead?.exemplo && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white"><MessageCircle className="h-4 w-4" />Abrir no WhatsApp</a>}
            </div>
            <p className="text-xs text-slate-500">Abre a conversa com o texto pronto. Você aperta enviar.</p>
            <Rotulo t="E-mail"><textarea rows={6} className={inp} value={f.follow_up_email} onChange={(e) => set({ follow_up_email: e.target.value })} /></Rotulo>
            <BotaoCopiar texto={f.follow_up_email} />
          </Painel>
          {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
          <Botao className="w-full" disabled={salvando} onClick={async () => {
            setSalvando(true); setOk(false); setErro("");
            try { const salvo = await salvar(f); if (!salvo) throw new Error("sem confirmação"); setOk(true); }
            catch { setErro("Não foi possível salvar. Seus ajustes continuam aqui; tente novamente."); }
            finally { setSalvando(false); }
          }}>{salvando ? "Salvando..." : ok ? "Salvo!" : "Salvar"}</Botao>
        </div>
      </div>
    </div>
  );
}

export default function Depois({ callId, voltar, irPara }: { callId: string; voltar: () => void; irPara: (t: string) => void }) {
  const calls = useColecao<Call>("calls");
  const leads = useColecao<Lead>("leads");
  const prods = useColecao<Produto>("produtos");
  const ob = useColecao<Objecao>("objecoes");
  if (calls.carregando || leads.carregando || prods.carregando) return <Carregando />;
  const call = calls.itens.find((c) => c.id === callId);
  if (!call) return <Vazio titulo="Call não encontrada"><Botao onClick={voltar}>Voltar</Botao></Vazio>;
  return <Form call={call} lead={leads.itens.find((l) => l.id === call.lead_id)} produto={prods.itens.find((p) => p.id === call.produto_id)}
    objecoes={ob.itens.filter((o) => o.produto_id === call.produto_id)} salvar={(p) => calls.atualizar(call.id, p)} voltar={voltar} irPara={irPara} />;
}
