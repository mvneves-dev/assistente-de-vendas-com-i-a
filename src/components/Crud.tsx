import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Botao, Confirmar, Erro, Modal, Rotulo, Selo, Vazio, inp } from "./ui";

export type Cp = { k: string; r: string; t?: "area" | "num" | "sel" | "bool"; op?: { v: string; l: string }[]; obr?: boolean; dica?: string };

type Props<T> = {
  itens: T[]; campos: Cp[]; padrao?: Record<string, any>; nome: string; vazio: string;
  resumo: (i: T) => { titulo: string; sub?: string; selo?: string; cor?: "green" | "amber" | "slate" };
  onSalvar: (id: string | undefined, d: any) => Promise<unknown>;
  onRemover: (id: string) => Promise<unknown>;
};

export function Crud<T extends { id: string }>({ itens, campos, padrao = {}, nome, vazio, resumo, onSalvar, onRemover }: Props<T>) {
  const [form, setForm] = useState<Record<string, any> | null>(null);
  const [id, setId] = useState<string>();
  const [erro, setErro] = useState("");
  const [apagar, setApagar] = useState<string>();
  const [salvando, setSalvando] = useState(false);

  const abrir = (i?: T) => { setId(i?.id); setForm(i ? { ...(i as any) } : { ...padrao }); setErro(""); };
  const salvar = async () => {
    const falta = campos.find((c) => c.obr && !String(form![c.k] ?? "").trim());
    if (falta) return setErro(`Preencha: ${falta.r}`);
    const d: any = { ...form };
    for (const c of campos) if (c.t === "num") d[c.k] = d[c.k] === "" || d[c.k] == null ? 0 : Number(d[c.k]);
    if (salvando) return;
    setSalvando(true); setErro("");
    try {
      const salvo = await onSalvar(id, d);
      if (!salvo) throw new Error("Sem confirmação");
      setForm(null);
    } catch { setErro("Não foi possível salvar. Tente de novo."); }
    finally { setSalvando(false); }
  };

  return (
    <div>
      <div className="mb-3 flex justify-end"><Botao onClick={() => abrir()}><Plus className="h-4 w-4" />Adicionar {nome}</Botao></div>
      {itens.length === 0 ? <Vazio titulo={vazio} /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {itens.map((i) => {
            const r = resumo(i);
            return (
              <div key={i.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-medium text-slate-900">{r.titulo}</p>{r.selo && <Selo cor={r.cor}>{r.selo}</Selo>}</div>
                  {r.sub && <p className="mt-1 line-clamp-3 text-sm text-slate-500">{r.sub}</p>}
                </div>
                <button onClick={() => abrir(i)} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100" aria-label="Editar"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setApagar(i.id)} className="flex h-11 w-11 items-center justify-center rounded-lg text-red-600 hover:bg-red-50" aria-label="Apagar"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}
      {form && (
        <Modal titulo={id ? `Editar ${nome}` : `Novo(a) ${nome}`} onFechar={() => setForm(null)}>
          <div className="space-y-3">
            {erro && <Erro texto={erro} />}
            {campos.map((c) => (
              <Rotulo key={c.k} t={c.r + (c.obr ? " *" : "")} dica={c.dica}>
                {c.t === "area" ? <textarea rows={3} className={inp} value={form[c.k] ?? ""} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })} />
                  : c.t === "bool" ? <input type="checkbox" className="h-6 w-6" checked={!!form[c.k]} onChange={(e) => setForm({ ...form, [c.k]: e.target.checked })} />
                  : c.t === "sel" ? (
                    <select className={inp} value={String(form[c.k] ?? "")} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })}>
                      {!c.obr && <option value="">(nenhum)</option>}
                      {c.op!.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  ) : <input type={c.t === "num" ? "number" : "text"} className={inp} value={form[c.k] ?? ""} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })} />}
              </Rotulo>
            ))}
            <div className="flex justify-end gap-2 pt-2"><Botao v="s" onClick={() => setForm(null)}>Cancelar</Botao><Botao disabled={salvando} onClick={salvar}>{salvando ? "Salvando..." : "Salvar"}</Botao></div>
          </div>
        </Modal>
      )}
      {apagar && <Confirmar texto="Este item será apagado de vez." onNao={() => setApagar(undefined)} onSim={async () => { await onRemover(apagar); setApagar(undefined); }} />}
    </div>
  );
}
