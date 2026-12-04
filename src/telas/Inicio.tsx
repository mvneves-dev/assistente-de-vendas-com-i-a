import { useState } from "react";
import { isToday } from "date-fns";
import { Botao, Carregando, Erro, Painel, Titulo, Vazio, dt } from "../components/ui";
import { useColecao } from "../lib/dados";
import { rotuloTipo } from "../lib/tipos";
import type { Call, Lacuna, Lead } from "../lib/tipos";

const Num = ({ n, t }: { n: number | string; t: string }) => (
  <Painel><p className="text-3xl font-semibold text-teal-800">{n}</p><p className="text-sm text-slate-500">{t}</p></Painel>
);

export default function Inicio({ abrir, irPara }: { abrir: (id: string) => void; irPara: (t: string) => void }) {
  const [fila, setFila] = useState("vencendo");
  const calls = useColecao<Call>("calls");
  const lac = useColecao<Lacuna>("lacunas");
  const leads = useColecao<Lead>("leads");
  if (calls.carregando || lac.carregando || leads.carregando) return <Carregando />;
  if (calls.erro || lac.erro || leads.erro) return <div><Erro texto="Não foi possível montar a mesa de vendas. Seus dados continuam salvos." /><Botao onClick={() => { calls.recarregar(); lac.recarregar(); leads.recarregar(); }}>Tentar de novo</Botao></div>;

  const hoje = calls.itens.filter((c) => isToday(new Date(c.inicio)));
  const venc = calls.itens.filter((c) => c.encerrada && c.resultado === "em_aberto" && c.proximo_passo_em && new Date(c.proximo_passo_em + "T23:59:59") <= new Date(Date.now() + 2 * 86400000));
  const sem = calls.itens.filter((c) => Date.now() - +new Date(c.inicio) <= 7 * 86400000);
  const cont: Record<string, number> = {};
  sem.forEach((c) => c.objecoes_levantadas.forEach((t) => (cont[t] = (cont[t] ?? 0) + 1)));
  const top = Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const uteis = calls.itens.flatMap((c) => c.cartoes).filter((x) => x.util === true).slice(0, 4);
  const enc = calls.itens.filter((c) => c.encerrada);
  const comPasso = enc.length ? Math.round((enc.filter((c) => c.proximo_passo).length / enc.length) * 100) : 0;
  const semData = calls.itens.filter(c => c.encerrada && c.resultado === "em_aberto" && (!c.proximo_passo || !c.proximo_passo_em));
  const lista = [...(fila === "sem_data" ? semData : venc)].sort((a, b) => (a.proximo_passo_em || "9999").localeCompare(b.proximo_passo_em || "9999"));
  const nome = (id: string) => leads.itens.find((l) => l.id === id)?.nome ?? "lead";

  return (
    <div>
      <Titulo t="Mesa de vendas" sub="Prepare a conversa e acompanhe o compromisso combinado com cada lead.">
        <Botao onClick={() => irPara("preparar")}>Preparar próxima conversa</Botao>
      </Titulo>
      {calls.itens.some(c => c.exemplo) && <p className="mb-4 border-l-2 border-teal-600 pl-3 text-sm text-slate-600">A mesa inclui conversas e valores de exemplo. Revise seus produtos, preços e argumentos em Base antes de usar com clientes.</p>}
      <section className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-4">
        <div className="max-w-xl">
          <h2 className="font-semibold">Contexto comercial e integrações</h2>
          <p className="text-sm text-slate-600">Produtos, leads e calls ficam neste navegador. O CRM externo não está sincronizado; configure uma API compatível para gerar rascunhos pós-call com IA.</p>
        </div>
        <Botao v="s" onClick={() => irPara("integracoes")}>Configurar API</Botao>
      </section>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Num n={hoje.length} t="Calls hoje" /><Num n={venc.length} t="Próximos passos vencendo" />
        <Num n={lac.itens.filter((l) => l.status === "aberta").length} t="Lacunas abertas" /><Num n={`${comPasso}%`} t="Calls com próximo passo" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Painel>
          <h2 className="mb-2 font-semibold">Retornos que precisam de dono</h2>
          <div className="mb-3 flex flex-wrap gap-2">{[["vencendo", `Até 2 dias (${venc.length})`], ["sem_data", `Sem compromisso (${semData.length})`]].map(([id, nome]) => <button key={id} type="button" aria-pressed={fila === id} onClick={() => setFila(id)} className={`min-h-11 rounded-lg px-3 text-xs ${fila === id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>{nome}</button>)}</div>
          {lista.length === 0 ? <p className="text-sm text-slate-500">Nenhum retorno nesta seleção.</p> : lista.map((c) => (
            <button key={c.id} onClick={() => abrir(c.id)} className="block min-h-[44px] w-full border-b border-slate-100 py-2 text-left text-sm last:border-0"><b>{nome(c.lead_id)}</b><br /><span className="text-slate-500">{c.proximo_passo || "Definir próximo passo"} · {c.proximo_passo_em ? dt(c.proximo_passo_em) : "Sem data marcada"}</span></button>
          ))}
        </Painel>
        <Painel>
          <h2 className="mb-2 font-semibold">Objeções mais ouvidas na semana</h2>
          {top.length === 0 ? <p className="text-sm text-slate-500">Ainda sem objeções registradas.</p> : top.map(([t, n]) => (
            <div key={t} className="flex items-center gap-2 py-1 text-sm"><span className="w-28">{rotuloTipo(t)}</span><div className="h-2 flex-1 rounded bg-slate-100"><div className="h-2 rounded bg-teal-600" style={{ width: `${(n / top[0][1]) * 100}%` }} /></div><b>{n}</b></div>
          ))}
        </Painel>
        <Painel>
          <h2 className="mb-2 font-semibold">Cartões que o time marcou como úteis</h2>
          {uteis.length === 0 ? <p className="text-sm text-slate-500">Marque "útil" nos cartões durante as calls.</p> : uteis.map((x) => <p key={x.id} className="border-b border-slate-100 py-2 text-sm last:border-0">{x.diga}</p>)}
        </Painel>
      </div>
      {calls.itens.length === 0 && <div className="mt-4"><Vazio titulo="Nenhuma call ainda" texto="Monte o roteiro em Preparar call e inicie a primeira em Call ao vivo." /></div>}
    </div>
  );
}
