import { useState } from "react";
import { Carregando, Erro, Selo, Titulo, Vazio, dt, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import type { Call, Lead, Produto } from "../lib/tipos";

const RES = { em_aberto: ["Em aberto", "amber"], ganhou: ["Ganhou", "green"], perdeu: ["Perdeu", "red"] } as const;

export default function Calls({ abrir }: { abrir: (id: string) => void }) {
  const calls = useColecao<Call>("calls");
  const leads = useColecao<Lead>("leads");
  const prods = useColecao<Produto>("produtos");
  const [prod, setProd] = useState("");
  const [res, setRes] = useState("");
  const [dias, setDias] = useState("0");
  const [busca, setBusca] = useState("");

  if (calls.carregando) return <Carregando />;
  const nomeLead = (id: string) => leads.itens.find((l) => l.id === id)?.nome ?? "—";
  const nomeProd = (id: string) => prods.itens.find((p) => p.id === id)?.nome ?? "—";
  const lista = calls.itens.filter((c) =>
    (!prod || c.produto_id === prod) && (!res || c.resultado === res) &&
    (dias === "0" || Date.now() - +new Date(c.inicio) <= Number(dias) * 86400000) &&
    nomeLead(c.lead_id).toLowerCase().includes(busca.toLowerCase()));

  return (
    <div>
      <Titulo t="Calls" sub="Toque numa call para ver o resumo e o follow-up." />
      {calls.erro && <Erro texto={calls.erro} />}
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input className={inp} placeholder="Buscar por lead" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className={inp} value={prod} onChange={(e) => setProd(e.target.value)}><option value="">Todos os produtos</option>{prods.itens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
        <select className={inp} value={res} onChange={(e) => setRes(e.target.value)}><option value="">Todos os resultados</option><option value="em_aberto">Em aberto</option><option value="ganhou">Ganhou</option><option value="perdeu">Perdeu</option></select>
        <select className={inp} value={dias} onChange={(e) => setDias(e.target.value)}><option value="0">Todo o período</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option></select>
      </div>
      {lista.length === 0 ? <Vazio titulo="Nenhuma call por aqui" texto="Inicie uma em Call ao vivo. Ela aparece nesta lista quando for encerrada." /> : (
        <>
          <div className="space-y-2 lg:hidden">
            {lista.map((c) => (
              <button key={c.id} onClick={() => abrir(c.id)} className="block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white p-4 text-left">
                <div className="flex items-center justify-between gap-2"><b>{nomeLead(c.lead_id)}</b><Selo cor={RES[c.resultado][1]}>{RES[c.resultado][0]}</Selo></div>
                <p className="text-sm text-slate-500">{nomeProd(c.produto_id)} · {dt(c.inicio)}</p>
              </button>
            ))}
          </div>
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500"><tr><th className="p-3">Data</th><th className="p-3">Lead</th><th className="p-3">Produto</th><th className="p-3">Próximo passo</th><th className="p-3">Resultado</th></tr></thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id} onClick={() => abrir(c.id)} className="cursor-pointer border-t border-slate-100 hover:bg-teal-50">
                    <td className="p-3">{dt(c.inicio)}</td><td className="p-3 font-medium">{nomeLead(c.lead_id)}</td><td className="p-3">{nomeProd(c.produto_id)}</td>
                    <td className="p-3">{c.proximo_passo ? `${c.proximo_passo} (${dt(c.proximo_passo_em)})` : "—"}</td>
                    <td className="p-3"><Selo cor={RES[c.resultado][1]}>{RES[c.resultado][0]}</Selo></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
