import { useState } from "react";
import { Carregando, Painel, Titulo, Vazio, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import type { Produto } from "../lib/tipos";
import { Objecoes, Oferta, Perguntas, Provas } from "./BaseListas";
import Treinar from "./Treinar";

const ABAS = ["Oferta", "Objeções", "Provas", "Perguntas", "Treinar com material"];

export default function Base() {
  const prods = useColecao<Produto>("produtos");
  const [aba, setAba] = useState(0);
  const [sel, setSel] = useState("");
  const pid = sel || prods.itens[0]?.id || "";

  if (prods.carregando) return <Carregando />;
  return (
    <div>
      <Titulo t="Base do produto" sub="Tudo o que o assistente pode usar na call. O que não estiver aqui, ele não diz." />
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-slate-200/60 p-1">
        {ABAS.map((a, i) => (
          <button key={a} onClick={() => setAba(i)} className={`min-h-[44px] shrink-0 rounded-lg px-4 text-sm font-medium ${aba === i ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"}`}>{a}</button>
        ))}
      </div>
      {aba === 0 ? <Oferta /> : !pid ? (
        <Vazio titulo="Cadastre um produto primeiro" texto="Vá na aba Oferta e adicione o produto que você vende." />
      ) : (
        <>
          <Painel className="mb-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-700">Produto:</span>
            <select className={inp + " max-w-sm"} value={pid} onChange={(e) => setSel(e.target.value)}>
              {prods.itens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </Painel>
          {aba === 1 && <Objecoes pid={pid} />}
          {aba === 2 && <Provas pid={pid} />}
          {aba === 3 && <Perguntas pid={pid} />}
          {aba === 4 && <Treinar pid={pid} />}
        </>
      )}
    </div>
  );
}
