import { useEffect, useState } from "react";
import { Check, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { Botao, Painel, inp } from "../components/ui";
import { gerarCartao } from "../lib/motor";
import { ITENS, rotuloTipo } from "../lib/tipos";
import type { Call, Cartao, Lead, Objecao, Pergunta, Produto, Prova } from "../lib/tipos";

type P = {
  call: Call; lead?: Lead; produto: Produto; objecoes: Objecao[]; provas: Prova[]; perguntas: Pergunta[];
  salvar: (p: Partial<Call>) => Promise<unknown>; lacuna: (t: string) => void; encerrar: () => void; erro?: string;
};

const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

function CartaoView({ c, marcar }: { c: Cartao; marcar: (u: boolean) => void }) {
  const cor = c.tipo === "sinal_de_compra" ? "border-emerald-400 bg-emerald-50" : c.tipo === "nada" ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white";
  return (
    <div className={`space-y-2 rounded-xl border p-4 ${cor}`}>
      <p className="text-xs text-slate-500">"{c.gatilho}"</p>
      <div><p className="text-xs font-bold uppercase text-teal-700">Diga</p><p className="text-sm text-slate-900">{c.diga}</p></div>
      {c.pergunte && <div><p className="text-xs font-bold uppercase text-sky-700">Pergunte</p><p className="text-sm">{c.pergunte}</p></div>}
      {c.prova_texto && <div><p className="text-xs font-bold uppercase text-emerald-700">Prova</p><p className="text-sm">{c.prova_texto}</p></div>}
      {c.cuidado && <div><p className="text-xs font-bold uppercase text-amber-700">Cuidado</p><p className="text-sm">{c.cuidado}</p></div>}
      <div className="flex gap-2 pt-1">
        <button onClick={() => marcar(true)} className={`flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border text-sm ${c.util === true ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}><ThumbsUp className="h-4 w-4" />Útil</button>
        <button onClick={() => marcar(false)} className={`flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border text-sm ${c.util === false ? "border-slate-700 bg-slate-700 text-white" : "border-slate-300 bg-white"}`}><ThumbsDown className="h-4 w-4" />Não serviu</button>
      </div>
    </div>
  );
}

export default function Sessao({ call, lead, produto, objecoes, provas, perguntas, salvar, lacuna, encerrar, erro }: P) {
  const [c, setC] = useState(call);
  const [texto, setTexto] = useState("");
  const [agora, setAgora] = useState(Date.now());
  const [erroLocal, setErroLocal] = useState("");
  const [encerrando, setEncerrando] = useState(false);
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t); }, []);

  const mudar = (p: Partial<Call>) => { setC((x) => ({ ...x, ...p })); salvar(p); };
  const disparar = (gatilho: string, objecaoId?: string) => {
    const r = gerarCartao({ gatilho, objecaoId, produto, objecoes, provas });
    const cartao: Cartao = { ...(r.cartao as any), id: String(Date.now()), em: new Date().toISOString() };
    const obj = objecoes.find((o) => o.id === cartao.objecao_id);
    mudar({ cartoes: [cartao, ...c.cartoes], objecoes_levantadas: obj ? [...c.objecoes_levantadas, obj.tipo] : c.objecoes_levantadas });
    if (r.lacuna) lacuna(r.lacuna);
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      const o = objecoes.find((x) => x.atalho === Number(e.key));
      if (o) disparar(o.como_o_cliente_fala.split(";")[0].trim(), o.id);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  const enviar = () => { if (texto.trim()) { disparar(texto.trim()); setTexto(""); } };
  const marcarCheck = (k: string, p: Partial<{ feito: boolean; frase: string }>) =>
    mudar({ checklist: { ...c.checklist, [k]: { feito: false, frase: "", ...c.checklist[k], ...p } } });
  const util = (id: string, u: boolean) => mudar({ cartoes: c.cartoes.map((x) => (x.id === id ? { ...x, util: x.util === u ? null : u } : x)) });

  return (
    <div>
      <Painel className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-900">{lead?.nome ?? "Lead"} <span className="font-normal text-slate-500">· {produto.nome}</span></p>
          <p className="text-xs text-slate-500">Modo manual: você digita o que o cliente disse. Nada é gravado ou transcrito.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-slate-900 px-3 py-2 font-mono text-lg text-lime-300">{mmss(agora - +new Date(c.inicio))}</span>
          <Botao v="r" disabled={encerrando} onClick={async () => {
            setEncerrando(true); setErroLocal("");
            try {
              const { id, criado_em, atualizado_em, ...dados } = c;
              if (!await salvar(dados)) throw new Error("Não salvo");
              await encerrar();
            } catch { setErroLocal("Não consegui salvar as anotações. Elas continuam aqui; tente encerrar de novo."); }
            finally { setEncerrando(false); }
          }}>Encerrar call</Botao>
        </div>
      </Painel>
      {(erro || erroLocal) && <p role="alert" className="mb-3 text-sm text-red-700">{erroLocal || erro}</p>}
      <div className="grid gap-4 lg:grid-cols-[260px_1fr_1.2fr]">
        <Painel className="order-3 space-y-3 lg:order-1">
          <h2 className="font-semibold text-slate-800">Descoberta</h2>
          {ITENS.map((i) => {
            const it = c.checklist[i.k];
            const q = perguntas.filter((p) => p.item === i.k).sort((a, b) => a.ordem - b.ordem)[0];
            return (
              <div key={i.k} className="space-y-1">
                <button onClick={() => marcarCheck(i.k, { feito: !it?.feito })} className="flex min-h-[44px] w-full items-center gap-2 text-left text-sm font-medium">
                  <span className={`flex h-6 w-6 items-center justify-center rounded border ${it?.feito ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300"}`}>{it?.feito && <Check className="h-4 w-4" />}</span>{i.r}
                </button>
                {q && !it?.feito && <p className="pl-8 text-xs text-slate-500">{q.pergunta}</p>}
                {it?.feito && <input className={inp + " ml-8 w-[calc(100%-2rem)]"} placeholder="O que o cliente disse" defaultValue={it.frase} onBlur={(e) => marcarCheck(i.k, { frase: e.target.value })} />}
              </div>
            );
          })}
        </Painel>
        <div className="order-1 space-y-4 lg:order-2">
          <Painel>
            <h2 className="mb-2 font-semibold text-slate-800">Objeções</h2>
            <div className="grid grid-cols-2 gap-2">
              {objecoes.map((o) => (
                <button key={o.id} onClick={() => disparar(o.como_o_cliente_fala.split(";")[0].trim(), o.id)} className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-left text-sm hover:border-teal-600 hover:bg-teal-50">
                  {o.atalho && <kbd className="mr-2 rounded bg-slate-200 px-1.5 text-xs">{o.atalho}</kbd>}{rotuloTipo(o.tipo)}
                </button>
              ))}
            </div>
            {objecoes.length === 0 && <p className="text-sm text-slate-500">Cadastre objeções na Base para ter os botões aqui.</p>}
          </Painel>
          <Painel>
            <label className="mb-1 block text-sm font-medium text-slate-700">O cliente disse...</label>
            <div className="flex gap-2">
              <input className={inp} value={texto} placeholder="poucas palavras, e Enter" onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && enviar()} />
              <Botao onClick={enviar} aria-label="Gerar cartão"><Send className="h-4 w-4" /></Botao>
            </div>
          </Painel>
          <Painel>
            <label className="mb-1 block text-sm font-medium text-slate-700">Anotações</label>
            <textarea rows={4} className={inp} defaultValue={c.anotacoes} onBlur={(e) => mudar({ anotacoes: e.target.value })} />
          </Painel>
        </div>
        <div className="order-2 space-y-3 lg:order-3">
          <h2 className="font-semibold text-slate-800">Cartões</h2>
          {c.cartoes.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Toque numa objeção ou digite o que o cliente disse. O cartão aparece aqui.</p>}
          {c.cartoes.map((x) => <CartaoView key={x.id} c={x} marcar={(u) => util(x.id, u)} />)}
        </div>
      </div>
    </div>
  );
}
