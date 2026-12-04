import { useState } from "react";
import { Botao, Carregando, Erro, Painel, Rotulo, Titulo, Vazio, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import type { Call, Lacuna, Lead, Objecao, Pergunta, Produto, Prova } from "../lib/tipos";
import Sessao from "./Sessao";

export default function AoVivo({ onEncerrar, irPara }: { onEncerrar: (id: string) => void; irPara: (t: string) => void }) {
  const calls = useColecao<Call>("calls");
  const leads = useColecao<Lead>("leads");
  const prods = useColecao<Produto>("produtos");
  const ob = useColecao<Objecao>("objecoes");
  const pr = useColecao<Prova>("provas");
  const pe = useColecao<Pergunta>("perguntas");
  const lac = useColecao<Lacuna>("lacunas");
  const [lid, setLid] = useState("");
  const [pid, setPid] = useState("");

  if (calls.carregando || leads.carregando || prods.carregando) return <Carregando />;
  const aberta = calls.itens.find((c) => !c.encerrada);

  if (aberta) {
    const produto = prods.itens.find((p) => p.id === aberta.produto_id);
    if (!produto) return <Vazio titulo="O produto desta call foi apagado" texto="Encerre a call ou cadastre o produto de novo." />;
    return (
      <Sessao key={aberta.id} call={aberta} produto={produto} lead={leads.itens.find((l) => l.id === aberta.lead_id)}
        objecoes={ob.itens.filter((o) => o.produto_id === produto.id && o.ativo).sort((a, b) => (a.atalho ?? 99) - (b.atalho ?? 99))}
        provas={pr.itens.filter((p) => p.produto_id === produto.id)} perguntas={pe.itens.filter((p) => p.produto_id === produto.id)}
        erro={calls.erro} salvar={(p) => calls.atualizar(aberta.id, p)}
        lacuna={(t) => lac.criar({ pergunta: t, call_id: aberta.id, produto_id: produto.id, status: "aberta", exemplo: false })}
        encerrar={async () => { const salvo = await calls.atualizar(aberta.id, { encerrada: true, fim: new Date().toISOString() }); if (salvo) onEncerrar(aberta.id); }} />
    );
  }

  const lead = leads.itens.find((l) => l.id === (lid || leads.itens[0]?.id));
  const prod = prods.itens.find((p) => p.id === (pid || prods.itens[0]?.id));
  if (!lead || !prod) return (
    <div><Titulo t="Call ao vivo" />
      <Vazio titulo="Falta cadastrar um lead e um produto" texto="Cadastre o produto na Base e o lead em Preparar call.">
        <div className="flex gap-2"><Botao onClick={() => irPara("base")}>Ir para a Base</Botao><Botao v="s" onClick={() => irPara("preparar")}>Cadastrar lead</Botao></div>
      </Vazio></div>
  );

  return (
    <div className="mx-auto max-w-xl">
      <Titulo t="Call ao vivo" sub="Escolha com quem você vai falar e comece." />
      {calls.erro && <Erro texto={calls.erro} />}
      <Painel className="space-y-3">
        <Rotulo t="Lead"><select className={inp} value={lead.id} onChange={(e) => setLid(e.target.value)}>{leads.itens.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select></Rotulo>
        <Rotulo t="Produto"><select className={inp} value={prod.id} onChange={(e) => setPid(e.target.value)}>{prods.itens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Rotulo>
        <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
          Esta versão funciona no modo manual: serve para call por telefone, online ou presencial. Você digita poucas palavras do que o cliente disse e o cartão sai das respostas aprovadas na Base. Não há gravação nem transcrição automática de áudio.
        </p>
        <Botao className="w-full" onClick={() => calls.criar({ lead_id: lead.id, produto_id: prod.id, inicio: new Date().toISOString(), encerrada: false, checklist: {}, objecoes_levantadas: [], cartoes: [], resultado: "em_aberto", exemplo: false })}>Iniciar call</Botao>
      </Painel>
    </div>
  );
}
