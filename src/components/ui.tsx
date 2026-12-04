import { ButtonHTMLAttributes, ReactNode, useState } from "react";
import { AlertTriangle, Check, Copy, Loader2, X } from "lucide-react";
import { format } from "date-fns";

export const inp = "w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";

export const dt = (s?: string) => {
  if (!s) return "—";
  const d = s.length === 10 ? new Date(s + "T12:00:00") : new Date(s);
  return isNaN(+d) ? "—" : format(d, "dd/MM/yyyy");
};

const VAR = {
  p: "bg-teal-700 text-white hover:bg-teal-800",
  s: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  r: "bg-red-600 text-white hover:bg-red-700",
  x: "text-slate-600 hover:bg-slate-100",
};
export function Botao({ v = "p", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: keyof typeof VAR }) {
  return <button {...p} className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:opacity-50 ${VAR[v]} ${className}`} />;
}

export function Rotulo({ t, dica, children }: { t: string; dica?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">{t}</span>
      {children}
      {dica && <span className="block text-xs text-slate-500">{dica}</span>}
    </label>
  );
}

export const Painel = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>
);

export const Titulo = ({ t, sub, children }: { t: string; sub?: string; children?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-xl font-semibold text-slate-900 lg:text-2xl">{t}</h1>
      {sub && <p className="text-sm text-slate-500">{sub}</p>}
    </div>
    {children}
  </div>
);

export const Carregando = () => (
  <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Carregando...</div>
);

export const Erro = ({ texto }: { texto: string }) => (
  <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertTriangle className="h-4 w-4 shrink-0" />{texto}</div>
);

export const Vazio = ({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
    <p className="font-medium text-slate-800">{titulo}</p>
    {texto && <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{texto}</p>}
    {children && <div className="mt-4 flex justify-center">{children}</div>}
  </div>
);

export const Selo = ({ children, cor = "slate" }: { children: ReactNode; cor?: "slate" | "green" | "amber" | "red" }) => {
  const c = { slate: "bg-slate-100 text-slate-600", green: "bg-emerald-100 text-emerald-700", amber: "bg-amber-100 text-amber-700", red: "bg-red-100 text-red-700" }[cor];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c}`}>{children}</span>;
};

export function Modal({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 lg:items-center lg:p-6">
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] lg:max-w-xl lg:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">{titulo}</h2>
          <button onClick={onFechar} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100" aria-label="Fechar"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirmar({ texto, onSim, onNao }: { texto: string; onSim: () => void; onNao: () => void }) {
  return (
    <Modal titulo="Tem certeza?" onFechar={onNao}>
      <p className="mb-5 text-sm text-slate-600">{texto}</p>
      <div className="flex justify-end gap-2"><Botao v="s" onClick={onNao}>Cancelar</Botao><Botao v="r" onClick={onSim}>Apagar</Botao></div>
    </Modal>
  );
}

export function BotaoCopiar({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); }
    catch {
      const t = document.createElement("textarea"); t.value = texto; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch { /* sem cópia */ }
      t.remove();
    }
    setOk(true); setTimeout(() => setOk(false), 1500);
  };
  return <Botao v="s" onClick={copiar}>{ok ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{ok ? "Copiado" : "Copiar"}</Botao>;
}
