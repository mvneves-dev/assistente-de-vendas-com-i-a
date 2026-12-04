import { useEffect, useState } from "react";
import { BookOpen, ClipboardList, HelpCircle, LayoutDashboard, LifeBuoy, PhoneCall, Radio, Settings } from "lucide-react";
import { Botao, Carregando, Erro } from "./components/ui";
import { prepararExemplos } from "./lib/dados";
import Ajuda from "./telas/Ajuda";
import AoVivo from "./telas/AoVivo";
import Base from "./telas/Base";
import Calls from "./telas/Calls";
import Depois from "./telas/Depois";
import Inicio from "./telas/Inicio";
import Integracoes from "./telas/Integracoes";
import Lacunas from "./telas/Lacunas";
import Preparar from "./telas/Preparar";

const NAV = [
  { id: "inicio", n: "Início", I: LayoutDashboard },
  { id: "preparar", n: "Preparar", I: ClipboardList },
  { id: "aovivo", n: "Ao vivo", I: Radio },
  { id: "calls", n: "Calls", I: PhoneCall },
  { id: "base", n: "Base", I: BookOpen },
  { id: "lacunas", n: "Lacunas", I: HelpCircle },
  { id: "integracoes", n: "Integrações", I: Settings },
  { id: "ajuda", n: "Ajuda", I: LifeBuoy },
];

export default function App() {
  const [tela, setTela] = useState("inicio");
  const [callId, setCallId] = useState("");
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState("");
  const [v, setV] = useState(0);

  useEffect(() => {
    prepararExemplos().then(() => setPronto(true)).catch((e) => {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir o sistema.");
    });
  }, []);

  const abrirCall = (id: string) => { setCallId(id); setTela("depois"); };
  const ativa = tela === "depois" ? "calls" : tela;
  const mobile = NAV.filter((x) => x.id !== "ajuda");

  if (erro) return <div className="p-6"><Erro texto={erro} /><Botao onClick={() => location.reload()}>Tentar de novo</Botao></div>;
  if (!pronto) return <div className="min-h-screen bg-slate-50"><Carregando /></div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-slate-900 p-4 text-slate-200 print:hidden lg:flex">
        <div className="mb-6 px-2"><p className="text-xs font-medium uppercase tracking-widest text-lime-300">VENDA CONSULTIVA</p><p className="mt-1 text-lg font-semibold leading-tight text-white">Assistente de vendas</p></div>
        <nav className="space-y-1">
          {NAV.map(({ id, n, I }) => (
            <button key={id} onClick={() => setTela(id)} className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm ${ativa === id ? "bg-teal-700 text-white" : "hover:bg-slate-800"}`}><I className="h-5 w-5" />{n}</button>
          ))}
        </nav>
      </aside>
      <header className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white print:hidden lg:hidden">
        <p className="text-sm font-semibold">Assistente de vendas</p>
        <button onClick={() => setTela("ajuda")} className="flex h-11 w-11 shrink-0 items-center justify-center" aria-label="Ajuda"><LifeBuoy className="h-5 w-5" /></button>
      </header>
      <main key={v} className="p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:ml-60 lg:p-8 lg:pb-8">
        {tela === "inicio" && <Inicio abrir={abrirCall} irPara={setTela} />}
        {tela === "preparar" && <Preparar />}
        {tela === "aovivo" && <AoVivo onEncerrar={abrirCall} irPara={setTela} />}
        {tela === "calls" && <Calls abrir={abrirCall} />}
        {tela === "depois" && <Depois callId={callId} voltar={() => setTela("calls")} irPara={setTela} />}
        {tela === "base" && <Base />}
        {tela === "lacunas" && <Lacunas />}
        {tela === "integracoes" && <Integracoes />}
        {tela === "ajuda" && <Ajuda onMudou={() => { setV(v + 1); setTela("inicio"); }} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] z-40 grid grid-cols-7 border-t border-slate-200 bg-white print:hidden lg:hidden">
        {mobile.map(({ id, n, I }) => (
          <button key={id} onClick={() => setTela(id)} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] ${ativa === id ? "text-teal-700" : "text-slate-500"}`}><I className="h-5 w-5" />{n}</button>
        ))}
      </nav>
    </div>
  );
}
