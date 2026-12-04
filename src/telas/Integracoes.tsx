import { useEffect, useState } from "react";
import { Botao, Erro, Painel, Rotulo, Titulo, inp } from "../components/ui";
import { ia, lerConfiguracaoApi, salvarConfiguracaoApi } from "../nucleo";
import type { ConfiguracaoApi } from "../nucleo";

export default function Integracoes() {
  const [config, setConfig] = useState<ConfiguracaoApi>({ apiKey: "", baseUrl: "", model: "" });
  const [erro, setErro] = useState("");
  const [estado, setEstado] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [testando, setTestando] = useState(false);

  useEffect(() => {
    try {
      setConfig(lerConfiguracaoApi());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar as configurações.");
    } finally {
      setCarregando(false);
    }
  }, []);

  function salvar() {
    setErro("");
    setEstado("");
    try {
      salvarConfiguracaoApi(config);
      setConfig(lerConfiguracaoApi());
      setEstado("Configurações salvas neste navegador.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar as configurações.");
    }
  }

  async function testar() {
    setErro("");
    setEstado("");
    setTestando(true);
    try {
      salvarConfiguracaoApi(config);
      const resposta = await ia.perguntar("Responda apenas: Conexão funcionando.");
      setEstado(resposta);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível testar a conexão.");
    } finally {
      setTestando(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Titulo t="Integrações / API" sub="Configure uma API de chat compatível com OpenAI para preparar rascunhos pós-call." />
      {carregando ? <p className="text-sm text-slate-500">Carregando configurações...</p> : (
        <Painel className="space-y-4">
          <p className="text-sm text-slate-600">A IA é opcional e usada somente para gerar resumo e follow-up. O modo ao vivo continua baseado nas respostas aprovadas da Base.</p>
          <Rotulo t="Chave de API">
            <input type="password" autoComplete="new-password" className={inp} value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })} placeholder="Cole sua chave de API" />
          </Rotulo>
          <Rotulo t="URL Base" dica="Inclua /v1. Para Ollama local: http://localhost:11434/v1.">
            <input className={inp} value={config.baseUrl} onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
              placeholder="https://api.openai.com/v1" />
          </Rotulo>
          <Rotulo t="Modelo">
            <input className={inp} value={config.model} onChange={(e) => setConfig({ ...config, model: e.target.value })}
              placeholder="gpt-4o-mini" />
          </Rotulo>
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            A chave fica sem criptografia no armazenamento deste navegador. Uma chave é exigida em provedores hospedados; no Ollama local ela pode ficar vazia. Não compartilhe este perfil nem publique credenciais.
          </p>
          {erro && <Erro texto={erro} />}
          {estado && <p role="status" className="text-sm text-emerald-800">{estado}</p>}
          <div className="flex flex-wrap gap-2">
            <Botao onClick={salvar}>Salvar configurações</Botao>
            <Botao v="s" disabled={testando} onClick={testar}>{testando ? "Testando..." : "Testar conexão"}</Botao>
          </div>
        </Painel>
      )}
    </div>
  );
}
