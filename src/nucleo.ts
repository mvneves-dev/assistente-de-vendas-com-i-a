const PREFIXO = "app:assistente-de-vendas:";
const CHAVE_API = PREFIXO + "integracoes:api";
const BASE_URL_PADRAO = "https://api.openai.com/v1";
const MODELO_PADRAO = "gpt-4o-mini";
const agora = () => new Date().toISOString();
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
type Registro = { id: string; criado_em: string; atualizado_em: string };

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return !!valor && typeof valor === "object" && !Array.isArray(valor);
}

function conferir(colecao: string) {
  if (!/^[a-z0-9_]{1,40}$/.test(colecao)) throw new Error('Nome de coleção inválido: "' + colecao + '".');
}

function ler<T extends Registro>(colecao: string): T[] {
  try {
    const salvo = localStorage.getItem(PREFIXO + colecao);
    if (salvo === null) return [];
    const lista: unknown = JSON.parse(salvo);
    if (!Array.isArray(lista)) throw new Error("Formato inválido");
    const registros: unknown[] = lista;
    if (registros.some((item) => !ehRegistro(item) || typeof item.id !== "string" || !item.id)) throw new Error("Formato inválido");
    return registros as T[];
  } catch {
    throw new Error("Não foi possível ler os dados deste sistema no navegador. Os dados existentes foram preservados. Confira o armazenamento antes de tentar novamente.");
  }
}

function gravar(colecao: string, lista: Registro[]) {
  try {
    localStorage.setItem(PREFIXO + colecao, JSON.stringify(lista));
  } catch {
    throw new Error("O navegador não tem mais espaço para guardar os dados deste sistema.");
  }
}

export type ConfiguracaoApi = { apiKey: string; baseUrl: string; model: string };

export function lerConfiguracaoApi(): ConfiguracaoApi {
  let salva: Partial<ConfiguracaoApi> = {};
  try {
    const valor = localStorage.getItem(CHAVE_API);
    if (valor !== null) {
      const dados: unknown = JSON.parse(valor);
      if (!ehRegistro(dados) || ["apiKey", "baseUrl", "model"].some((chave) => typeof dados[chave] !== "string")) {
        throw new Error("Formato inválido");
      }
      salva = dados as ConfiguracaoApi;
    }
  } catch {
    throw new Error("Não foi possível ler as configurações de API salvas neste navegador.");
  }
  return {
    apiKey: salva.apiKey || import.meta.env.VITE_OPENAI_API_KEY || "",
    baseUrl: salva.baseUrl || import.meta.env.VITE_OPENAI_BASE_URL || BASE_URL_PADRAO,
    model: salva.model || import.meta.env.VITE_OPENAI_MODEL || MODELO_PADRAO,
  };
}

export function salvarConfiguracaoApi(config: ConfiguracaoApi): void {
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, "");
  const model = config.model.trim();
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error("Digite uma URL Base válida, incluindo http:// ou https://.");
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("A URL Base precisa usar HTTP ou HTTPS.");
  if (!model) throw new Error("Digite o nome do modelo.");
  try {
    localStorage.setItem(CHAVE_API, JSON.stringify({ apiKey: config.apiKey.trim(), baseUrl, model }));
  } catch {
    throw new Error("Não foi possível salvar as configurações de API neste navegador.");
  }
}

type MensagemChat = { role: "system" | "user" | "assistant"; content: string };
type OpcoesIa = { systemPrompt?: string; maxTokens?: number; temperature?: number; respostaJson?: boolean };

function endpointApi(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  return base.endsWith("/chat/completions") ? base : base + "/chat/completions";
}

async function completar(mensagens: MensagemChat[], opcoes: OpcoesIa = {}): Promise<string> {
  const config = lerConfiguracaoApi();
  const url = new URL(config.baseUrl);
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  if (!config.apiKey && !local) {
    throw new Error("Configure sua chave de API no menu Integrações / API antes de gerar o follow-up.");
  }
  const corpo = {
    model: config.model,
    messages: [
      ...(opcoes.systemPrompt ? [{ role: "system" as const, content: opcoes.systemPrompt }] : []),
      ...mensagens,
    ],
    ...(opcoes.maxTokens ? { max_tokens: opcoes.maxTokens } : {}),
    ...(opcoes.temperature === undefined ? {} : { temperature: opcoes.temperature }),
    ...(opcoes.respostaJson ? { response_format: { type: "json_object" } } : {}),
  };
  let resposta: Response;
  try {
    resposta = await fetch(endpointApi(config.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify(corpo),
    });
  } catch {
    throw new Error("Não foi possível acessar a API. Confira a URL Base, a conexão e se o provedor está disponível.");
  }
  if (!resposta.ok) throw new Error(`A API respondeu com erro (${resposta.status}). Confira as credenciais, o modelo e a URL Base.`);
  let dados: unknown;
  try {
    dados = await resposta.json();
  } catch {
    throw new Error("A API retornou uma resposta que não pôde ser lida.");
  }
  if (!ehRegistro(dados) || !Array.isArray(dados.choices)) {
    throw new Error("A API retornou uma resposta fora do formato compatível com OpenAI.");
  }
  const escolha = dados.choices[0];
  if (!ehRegistro(escolha) || !ehRegistro(escolha.message) || typeof escolha.message.content !== "string") {
    throw new Error("A API não retornou texto para a conversa.");
  }
  return escolha.message.content;
}

export const db = {
  observar(callback: () => void) {
    const mudou = (ev: StorageEvent) => { if (!ev.key || ev.key.startsWith(PREFIXO)) callback(); };
    addEventListener("storage", mudou);
    return () => removeEventListener("storage", mudou);
  },
  colecao<T extends Registro>(nome: string) {
    return {
      listar: async (): Promise<T[]> => { conferir(nome); return ler<T>(nome); },
      obter: async (id: string): Promise<T | null> => { conferir(nome); return ler<T>(nome).find((x) => x.id === id) ?? null; },
      criar: async (dados: Omit<T, keyof Registro>): Promise<T> => {
        conferir(nome);
        const lista = ler<T>(nome);
        const item = { ...(dados || {}), id: novoId(), criado_em: agora(), atualizado_em: agora() } as T;
        lista.unshift(item);
        gravar(nome, lista);
        return item;
      },
      atualizar: async (id: string, dados: Partial<T>): Promise<T> => {
        conferir(nome);
        const lista = ler<T>(nome);
        const i = lista.findIndex((x) => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista[i] = { ...lista[i], ...(dados || {}), id: lista[i].id, criado_em: lista[i].criado_em, atualizado_em: agora() };
        gravar(nome, lista);
        return lista[i];
      },
      remover: async (id: string) => {
        conferir(nome);
        const lista = ler<T>(nome);
        const i = lista.findIndex((x) => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista.splice(i, 1);
        gravar(nome, lista);
      },
    };
  },
};
export const compartilhados = { colecao: db.colecao, observar: db.observar };
export const conexoes = {
  async chamar(_nome: string, pedido?: unknown): Promise<{ ok: boolean; dados: unknown }> {
    if (!ehRegistro(pedido) || !ehRegistro(pedido.corpo)) {
      throw new Error("A chamada precisa usar o formato de mensagens compatível com OpenAI.");
    }
    const corpo = pedido.corpo;
    const mensagens = corpo.messages;
    if (!Array.isArray(mensagens)) {
      throw new Error("A chamada precisa usar o formato de mensagens compatível com OpenAI.");
    }
    if (mensagens.some((mensagem) =>
      !ehRegistro(mensagem) ||
      !["system", "user", "assistant"].includes(String(mensagem.role)) ||
      typeof mensagem.content !== "string",
    )) {
      throw new Error("A chamada contém uma mensagem fora do formato compatível com OpenAI.");
    }
    const opcoes: OpcoesIa = {
      ...(typeof corpo.max_tokens === "number" ? { maxTokens: corpo.max_tokens } : {}),
      ...(typeof corpo.temperature === "number" ? { temperature: corpo.temperature } : {}),
      ...(ehRegistro(corpo.response_format) && corpo.response_format.type === "json_object" ? { respostaJson: true } : {}),
    };
    return {
      ok: true,
      dados: { choices: [{ message: { content: await completar(mensagens as MensagemChat[], opcoes) } }] },
    };
  },
};
export const ia = {
  async perguntar(pergunta: string, opcoes: OpcoesIa = {}): Promise<string> {
    if (!pergunta.trim()) throw new Error("Digite uma solicitação antes de chamar a IA.");
    return completar([{ role: "user", content: pergunta }], opcoes);
  },
};
export const arquivos = {
  async enviar(arquivo: Blob): Promise<{ id: string; url: string }> {
    if (!arquivo || String(arquivo.type || "").indexOf("image/") !== 0 || arquivo.type.indexOf("svg") >= 0) {
      throw new Error("Só dá pra guardar imagem: JPG, PNG, WebP ou GIF.");
    }
    const url = await new Promise<string>((pronto, falhou) => {
      const leitor = new FileReader();
      leitor.onload = () => pronto(String(leitor.result));
      leitor.onerror = () => falhou(new Error("Não deu pra abrir essa imagem."));
      leitor.onabort = () => falhou(new Error("A leitura da imagem foi interrompida."));
      leitor.readAsDataURL(arquivo);
    });
    const id = novoId();
    try {
      localStorage.setItem(PREFIXO + "arquivo:" + id, url);
    } catch {
      throw new Error("O navegador não tem mais espaço para guardar esta imagem.");
    }
    return { id, url };
  },
  async apagar(id: string): Promise<void> {
    try {
      localStorage.removeItem(PREFIXO + "arquivo:" + id);
    } catch {
      throw new Error("Não foi possível remover esta imagem do navegador.");
    }
  },
};
