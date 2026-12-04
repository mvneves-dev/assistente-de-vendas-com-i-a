import { useState } from "react";
import { Printer } from "lucide-react";
import { Crud, Cp } from "../components/Crud";
import { Botao, Carregando, Erro, Painel, Rotulo, Titulo, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import { preparar } from "../lib/motor";
import { ITENS, rotuloTipo } from "../lib/tipos";
import type { Lead, Objecao, Pergunta, Produto, Prova } from "../lib/tipos";

const CP_LEAD: Cp[] = [
  { k: "nome", r: "Nome", obr: true }, { k: "empresa", r: "Empresa" }, { k: "segmento", r: "Segmento" },
  { k: "telefone", r: "WhatsApp (com DDD)" }, { k: "origem", r: "Origem" },
  { k: "o_que_ja_sabemos", r: "O que já sabemos", t: "area" },
];

export default function Preparar() {
  const leads = useColecao<Lead>("leads");
  const prods = useColecao<Produto>("produtos");
  const ob = useColecao<Objecao>("objecoes");
  const pr = useColecao<Prova>("provas");
  const pe = useColecao<Pergunta>("perguntas");
  const [lid, setLid] = useState("");
  const [pid, setPid] = useState("");
  const [folha, setFolha] = useState<ReturnType<typeof preparar> | null>(null);
  const lead = leads.itens.find((l) => l.id === (lid || leads.itens[0]?.id));
  const prod = prods.itens.find((p) => p.id === (pid || prods.itens[0]?.id));

  if (leads.carregando || prods.carregando) return <Carregando />;
  const montar = () => lead && prod && setFolha(preparar(lead, prod, pe.itens.filter((x) => x.produto_id === prod.id), ob.itens.filter((x) => x.produto_id === prod.id), pr.itens.filter((x) => x.produto_id === prod.id)));

  return (
    <div>
      <Titulo t="Preparar call" sub="Uma folha com o roteiro, montada só com o que está na Base." />
      {(leads.erro || prods.erro) && <Erro texto={leads.erro || prods.erro} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 print:hidden">
          <Painel className="space-y-3">
            <Rotulo t="Lead"><select className={inp} value={lead?.id ?? ""} onChange={(e) => { setLid(e.target.value); setFolha(null); }}>{leads.itens.map((l) => <option key={l.id} value={l.id}>{l.nome} {l.empresa ? `· ${l.empresa}` : ""}</option>)}</select></Rotulo>
            <Rotulo t="Produto"><select className={inp} value={prod?.id ?? ""} onChange={(e) => { setPid(e.target.value); setFolha(null); }}>{prods.itens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Rotulo>
            <Botao disabled={!lead || !prod} onClick={montar}>Montar folha</Botao>
            {(!lead || !prod) && <p className="text-sm text-slate-500">Cadastre um lead abaixo e um produto na Base.</p>}
          </Painel>
          <h2 className="font-semibold text-slate-800">Leads</h2>
          <Crud nome="lead" vazio="Nenhum lead ainda." campos={CP_LEAD} itens={leads.itens}
            resumo={(l) => ({ titulo: l.nome, sub: [l.empresa, l.segmento].filter(Boolean).join(" · "), selo: l.exemplo ? "Exemplo" : undefined })}
            onSalvar={(id, d) => (id ? leads.atualizar(id, d) : leads.criar({ ...d, exemplo: false }))} onRemover={leads.remover} />
        </div>
        <div>
          {folha && lead && prod ? (
            <Painel className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div><h2 className="text-lg font-semibold">{lead.nome}{lead.empresa ? ` · ${lead.empresa}` : ""}</h2><p className="text-sm text-slate-500">{prod.nome}</p></div>
                <Botao v="s" className="print:hidden" onClick={() => window.print()}><Printer className="h-4 w-4" />Imprimir</Botao>
              </div>
              <section><h3 className="text-xs font-semibold uppercase text-teal-700">Abertura</h3><p className="text-sm">{folha.abertura}</p></section>
              <section>
                <h3 className="text-xs font-semibold uppercase text-teal-700">5 perguntas de descoberta</h3>
                <ol className="list-decimal space-y-1 pl-5 text-sm">{folha.perguntas.map((q) => <li key={q.id}><b>{ITENS.find((i) => i.k === q.item)?.r}:</b> {q.pergunta}</li>)}</ol>
                {folha.perguntas.length === 0 && <p className="text-sm text-slate-500">Cadastre perguntas na Base.</p>}
              </section>
              <section>
                <h3 className="text-xs font-semibold uppercase text-teal-700">Objeções mais prováveis</h3>
                {folha.objecoes.map((o) => <div key={o.id} className="mt-1 text-sm"><b>{rotuloTipo(o.tipo)}:</b> {o.resposta_aprovada}</div>)}
              </section>
              <section><h3 className="text-xs font-semibold uppercase text-teal-700">Prova verificada</h3><p className="text-sm">{folha.prova ? folha.prova.texto : "Nenhuma prova verificada na base. Não cite casos nesta call."}</p></section>
              <section><h3 className="text-xs font-semibold uppercase text-teal-700">Próximo passo a propor</h3><p className="text-sm">{folha.proximo}</p></section>
            </Painel>
          ) : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 print:hidden">A folha aparece aqui depois de escolher o lead e o produto.</div>}
        </div>
      </div>
    </div>
  );
}
