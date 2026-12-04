import { useState } from "react";
import { Botao, Painel, Rotulo, Vazio, inp } from "../components/ui";
import { useColecao } from "../lib/dados";
import { ITENS, TIPOS_OBJ } from "../lib/tipos";
import type { Objecao, Pergunta, Prova } from "../lib/tipos";

type Ficha = { id: string; tipo: "objecao" | "prova" | "pergunta"; a: string; b: string; x: string };

function ler(texto: string): Ficha[] {
  const ls = texto.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: Omit<Ficha, "id">[] = [];
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    let m = l.match(/^obje[çc][ãa]o\s*[:\-]\s*(.+)/i);
    if (m) {
      const r = ls[i + 1]?.match(/^resposta\s*[:\-]\s*(.+)/i);
      if (r) i++;
      out.push({ tipo: "objecao", a: m[1], b: r ? r[1] : "", x: "preco" });
    } else if ((m = l.match(/^prova\s*[:\-]\s*(.+)/i))) out.push({ tipo: "prova", a: m[1].slice(0, 60), b: m[1], x: "" });
    else if ((m = l.match(/^pergunta\s*[:\-]\s*(.+)/i))) out.push({ tipo: "pergunta", a: m[1], b: "", x: "dor" });
    else if (l.endsWith("?") && l.length < 160) out.push({ tipo: "pergunta", a: l, b: "", x: "dor" });
  }
  return out.map((f, i) => ({ ...f, id: String(i) }));
}

export default function Treinar({ pid }: { pid: string }) {
  const [texto, setTexto] = useState("");
  const [titulo, setTitulo] = useState("");
  const [fichas, setFichas] = useState<Ficha[] | null>(null);
  const [aviso, setAviso] = useState("");
  const ob = useColecao<Objecao>("objecoes");
  const pr = useColecao<Prova>("provas");
  const pe = useColecao<Pergunta>("perguntas");

  const set = (id: string, p: Partial<Ficha>) => setFichas((f) => f!.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const tirar = (id: string) => setFichas((f) => f!.filter((x) => x.id !== id));

  const aprovar = async (f: Ficha) => {
    if (f.tipo === "objecao") {
      if (!f.b.trim()) return setAviso("Escreva a resposta aprovada antes de aprovar a objeção.");
      await ob.criar({ produto_id: pid, tipo: f.x, como_o_cliente_fala: f.a, resposta_aprovada: f.b, ativo: true, exemplo: false });
    } else if (f.tipo === "prova") {
      await pr.criar({ produto_id: pid, titulo: f.a, texto: f.b, fonte: `Material: ${titulo || "sem título"}`, autorizada_pelo_cliente: false, verificada: false, exemplo: false });
    } else {
      await pe.criar({ produto_id: pid, item: f.x, pergunta: f.a, por_que_perguntar: "", ordem: pe.itens.length + 1, exemplo: false });
    }
    setAviso(""); tirar(f.id);
  };

  return (
    <div className="space-y-4">
      <Painel>
        <p className="mb-3 text-sm text-slate-600">
          Cole aqui uma página de vendas, proposta, FAQ ou roteiro. O sistema procura trechos marcados com <b>Objeção:</b>, <b>Resposta:</b>, <b>Prova:</b> e <b>Pergunta:</b>, e também frases terminadas em "?". Nada entra na base sem a sua aprovação. Prova entra sempre como não verificada.
        </p>
        <div className="space-y-3">
          <Rotulo t="Título do material"><input className={inp} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></Rotulo>
          <Rotulo t="Texto do material" dica="Para PDF, abra o arquivo, copie o texto e cole aqui.">
            <textarea rows={8} className={inp} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={"Objeção: Está caro\nResposta: Entendo...\nProva: Caso da Clínica X...\nPergunta: Quantos atendimentos por dia?"} />
          </Rotulo>
          <Botao disabled={!texto.trim()} onClick={() => { setFichas(ler(texto)); setAviso(""); }}>Ler material</Botao>
        </div>
      </Painel>
      {aviso && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{aviso}</p>}
      {fichas && fichas.length === 0 && <Vazio titulo="Nenhuma ficha encontrada" texto="Use os marcadores Objeção:, Resposta:, Prova: e Pergunta: no começo das linhas." />}
      <div className="grid gap-3 lg:grid-cols-2">
        {fichas?.map((f) => (
          <Painel key={f.id} className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{f.tipo === "objecao" ? "Objeção" : f.tipo === "prova" ? "Prova (entra não verificada)" : "Pergunta de descoberta"}</p>
            {f.tipo === "objecao" && <select className={inp} value={f.x} onChange={(e) => set(f.id, { x: e.target.value })}>{TIPOS_OBJ.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}</select>}
            {f.tipo === "pergunta" && <select className={inp} value={f.x} onChange={(e) => set(f.id, { x: e.target.value })}>{ITENS.map((t) => <option key={t.k} value={t.k}>{t.r}</option>)}</select>}
            <textarea rows={2} className={inp} value={f.a} onChange={(e) => set(f.id, { a: e.target.value })} />
            {f.tipo !== "pergunta" && <textarea rows={3} className={inp} placeholder={f.tipo === "objecao" ? "Resposta aprovada" : "Texto da prova"} value={f.b} onChange={(e) => set(f.id, { b: e.target.value })} />}
            <div className="flex gap-2"><Botao onClick={() => aprovar(f)}>Aprovar</Botao><Botao v="s" onClick={() => tirar(f.id)}>Recusar</Botao></div>
          </Painel>
        ))}
      </div>
    </div>
  );
}
