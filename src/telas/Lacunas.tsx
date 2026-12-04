import { useState } from "react";
import { Botao, Carregando, Erro, Modal, Painel, Rotulo, Selo, Titulo, Vazio, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import type { Call, Lacuna, Lead, Objecao, Produto } from "../lib/tipos";

export default function Lacunas() {
  const lac = useColecao<Lacuna>("lacunas");
  const calls = useColecao<Call>("calls");
  const leads = useColecao<Lead>("leads");
  const prods = useColecao<Produto>("produtos");
  const ob = useColecao<Objecao>("objecoes");
  const [alvo, setAlvo] = useState<Lacuna>();
  const [resp, setResp] = useState("");
  const [virar, setVirar] = useState("objecao");
  const [erro, setErro] = useState("");

  if (lac.carregando) return <Carregando />;
  const origem = (l: Lacuna) => {
    const c = calls.itens.find((x) => x.id === l.call_id);
    return c ? `Call com ${leads.itens.find((x) => x.id === c.lead_id)?.nome ?? "lead"}` : "Sem call de origem";
  };

  const salvar = async () => {
    if (!alvo) return;
    if (!resp.trim()) return setErro("Escreva a resposta.");
    const produto = prods.itens.find((p) => p.id === alvo.produto_id) ?? prods.itens[0];
    if (!produto) return setErro("Cadastre um produto na Base primeiro.");
    if (virar === "produto") await prods.atualizar(produto.id, { diferenciais: `${produto.diferenciais ?? ""}\n${resp}`.trim() });
    else await ob.criar({ produto_id: produto.id, tipo: "tecnica", como_o_cliente_fala: alvo.pergunta, resposta_aprovada: resp, ativo: true, exemplo: false });
    await lac.atualizar(alvo.id, { status: "respondida", virou: virar });
    setAlvo(undefined); setResp(""); setErro("");
  };

  const abertas = lac.itens.filter((l) => l.status === "aberta");
  const feitas = lac.itens.filter((l) => l.status === "respondida");
  return (
    <div>
      <Titulo t="Lacunas" sub="Perguntas que o cliente fez e a base não cobria. Responda uma vez e o sistema passa a saber." />
      {lac.erro && <Erro texto={lac.erro} />}
      {abertas.length === 0 ? <Vazio titulo="Nenhuma lacuna aberta" texto="Quando o cliente perguntar algo fora da base, a pergunta aparece aqui." /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {abertas.map((l) => (
            <Painel key={l.id} className="flex items-center gap-3">
              <div className="flex-1"><p className="font-medium text-slate-900">"{l.pergunta}"</p><p className="text-sm text-slate-500">{origem(l)}</p></div>
              <Botao onClick={() => { setAlvo(l); setResp(""); setErro(""); }}>Responder</Botao>
            </Painel>
          ))}
        </div>
      )}
      {feitas.length > 0 && (
        <div className="mt-6"><h2 className="mb-2 font-semibold text-slate-800">Já respondidas</h2>
          <div className="space-y-2">{feitas.map((l) => <div key={l.id} className="flex items-center justify-between rounded-lg bg-white p-3 text-sm"><span>{l.pergunta}</span><Selo cor="green">virou {l.virou === "produto" ? "ajuste no produto" : l.virou === "faq" ? "FAQ" : "objeção"}</Selo></div>)}</div>
        </div>
      )}
      {alvo && (
        <Modal titulo="Responder lacuna" onFechar={() => setAlvo(undefined)}>
          <div className="space-y-3">
            {erro && <Erro texto={erro} />}
            <p className="text-sm text-slate-600">"{alvo.pergunta}"</p>
            <Rotulo t="Resposta aprovada"><textarea rows={4} className={inp} value={resp} onChange={(e) => setResp(e.target.value)} /></Rotulo>
            <Rotulo t="Transformar em">
              <select className={inp} value={virar} onChange={(e) => setVirar(e.target.value)}>
                <option value="objecao">Objeção</option><option value="faq">FAQ (pergunta técnica)</option><option value="produto">Ajuste no produto (diferenciais)</option>
              </select>
            </Rotulo>
            <div className="flex justify-end gap-2"><Botao v="s" onClick={() => setAlvo(undefined)}>Cancelar</Botao><Botao onClick={salvar}>Salvar na base</Botao></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
