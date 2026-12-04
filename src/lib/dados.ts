import { useCallback, useEffect, useState } from "react";
import { db } from "../nucleo";

export function useColecao<T extends { id: string }>(nome: string) {
  const col = db.colecao<any>(nome);
  const [itens, setItens] = useState<T[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const recarregar = useCallback(async () => {
    try { setItens(await col.listar()); setErro(""); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível carregar os dados. Tente de novo."); }
    setCarregando(false);
  }, [nome]);
  useEffect(() => { recarregar(); }, [recarregar]);
  useEffect(() => db.observar(() => { void recarregar(); }), [recarregar]);

  const rodar = async (f: () => Promise<any>) => {
    try { const r = await f(); await recarregar(); return r as T; }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar. Tente de novo."); return undefined; }
  };
  return {
    itens, carregando, erro, recarregar,
    criar: (d: Partial<T>) => rodar(() => col.criar(d)),
    atualizar: (id: string, d: Partial<T>) => rodar(() => col.atualizar(id, { ...d, exemplo: false })),
    remover: (id: string) => rodar(() => col.remover(id)),
  };
}

const COLECOES = ["produtos", "objecoes", "provas", "perguntas", "leads", "calls", "lacunas"];

export async function apagarExemplos() {
  const listas = Object.fromEntries(await Promise.all(COLECOES.map(async n => [n, await db.colecao<any>(n).listar()])));
  const calls = listas.calls.filter((x: any) => !x.exemplo);
  const prods = new Set([...listas.produtos.filter((x: any) => !x.exemplo).map((x: any) => x.id), ...calls.map((x: any) => x.produto_id), ...["objecoes", "provas", "perguntas"].flatMap(n => listas[n].filter((x: any) => !x.exemplo).map((x: any) => x.produto_id))]);
  const leads = new Set(calls.map((x: any) => x.lead_id));
  await db.colecao<any>("configuracoes").criar({ chave: "exemplos_apagados", valor: "sim" });
  for (const n of COLECOES) {
    const c = db.colecao<any>(n);
    for (const i of listas[n]) if (i.exemplo) {
      const manter = (n === "produtos" && prods.has(i.id)) || (n === "leads" && leads.has(i.id)) || (["objecoes", "provas", "perguntas"].includes(n) && prods.has(i.produto_id));
      if (manter) await c.atualizar(i.id, { exemplo: false });
      else await c.remover(i.id);
    }
  }
}

let semeando: Promise<void> | null = null;
export function prepararExemplos() {
  if (!semeando) {
    semeando = semear().catch((e) => { semeando = null; throw e; });
  }
  return semeando;
}

async function semear() {
  const prods = await db.colecao<any>("produtos").listar();
  const cfg = await db.colecao<any>("configuracoes").listar();
  if (prods.length || cfg.some((c: any) => c.chave === "exemplos_apagados")) return;
  const c = (n: string, d: any) => db.colecao<any>(n).criar({ ...d, exemplo: true });

  const p = await c("produtos", {
    nome: "Recepcionista de I.A para clínicas",
    o_que_e: "Atendente virtual que responde pacientes no WhatsApp, agenda consultas e confirma presença.",
    para_quem: "Clínicas e consultórios com a secretária sobrecarregada.",
    o_que_entrega: "Respostas em segundos, agenda organizada e menos faltas.",
    preco_e_condicoes: "EXEMPLO: R$ 497 por mês, sem fidelidade. Troque pelos seus valores.",
    desconto_maximo: 10,
    garantia: "EXEMPLO: 7 dias para cancelar sem custo.",
    diferenciais: "Configuração feita junto com a clínica. Passa para uma pessoa quando precisa.",
    nao_prometer: "Não prometer aumento de faturamento nem diagnóstico feito por I.A.",
  });
  const p1 = await c("provas", { produto_id: p.id, titulo: "Caso de clínica de estética (exemplo)", texto: "troque por um caso real seu", fonte: "", autorizada_pelo_cliente: false, verificada: false });
  await c("provas", { produto_id: p.id, titulo: "Depoimento de dentista (exemplo)", texto: "troque por um caso real seu", fonte: "", autorizada_pelo_cliente: false, verificada: false });

  const obj = [
    ["preco", "Tá caro; é muito caro; tem desconto?", "Entendo, investimento importa. Hoje são R$ 497 por mês, sem fidelidade, e dá para cancelar em 7 dias se não fizer sentido.", "Quantas consultas vocês perdem por mês por demora na resposta?"],
    ["tempo", "Agora não é o momento; estou sem tempo", "Faz sentido, a rotina é corrida. A configuração é feita junto com a sua equipe, então não pesa no seu dia.", "O que precisaria mudar para esse assunto entrar na pauta?"],
    ["autoridade", "Preciso falar com meu sócio", "Claro, decisão assim é melhor tomada junto. Posso te ajudar com um resumo para levar ao seu sócio.", "Seu sócio prefere entrar numa conversa rápida com a gente?"],
    ["confianca", "Já tentei robô e não funcionou; não confio", "Faz sentido desconfiar. Aqui a configuração é feita com a clínica, e a conversa passa para uma pessoa quando precisa.", "O que não funcionou da última vez?"],
    ["encaixe", "Minha clínica é diferente; não serve para mim", "Cada clínica tem sua rotina, e por isso a configuração parte do jeito que vocês atendem hoje.", "Como é o atendimento de vocês hoje, do primeiro contato ao agendamento?"],
    ["concorrente", "Já uso outro sistema; já tenho uma ferramenta", "Ótimo, então vocês já valorizam organizar o atendimento. O foco aqui é responder pacientes e agendar no WhatsApp.", "O que a ferramenta atual não resolve hoje?"],
  ];
  for (let i = 0; i < obj.length; i++) {
    await c("objecoes", { produto_id: p.id, tipo: obj[i][0], como_o_cliente_fala: obj[i][1], resposta_aprovada: obj[i][2], pergunta_de_volta: obj[i][3], atalho: i + 1, ativo: true, prova_id: obj[i][0] === "confianca" ? p1.id : undefined });
  }
  const perg = [
    ["dor", "O que mais te atrapalha hoje no atendimento aos pacientes?", "Descobre a dor real."],
    ["impacto", "O que isso custa para a clínica no fim do mês?", "Mostra o tamanho do problema."],
    ["decisor", "Quem mais participa dessa decisão?", "Evita surpresa no fim."],
    ["orcamento", "Já existe um valor reservado para resolver isso?", "Alinha expectativa."],
    ["prazo", "Para quando vocês gostariam de ter isso funcionando?", "Mostra urgência."],
    ["solucao_atual", "Como vocês resolvem isso hoje?", "Revela o concorrente real."],
    ["proximo_passo", "Qual seria o melhor próximo passo para você?", "Fecha a call com ação."],
  ];
  for (let i = 0; i < perg.length; i++) await c("perguntas", { produto_id: p.id, item: perg[i][0], pergunta: perg[i][1], por_que_perguntar: perg[i][2], ordem: i + 1 });

  const l1 = await c("leads", { nome: "Dra. Camila Rocha", empresa: "Clínica Sorriso Vivo", segmento: "Odontologia", origem: "Indicação", telefone: "11999990001", o_que_ja_sabemos: "Tem 2 recepcionistas e perde pacientes fora do horário." });
  await c("leads", { nome: "Marcos Lima", empresa: "Estética Bella", segmento: "Estética", origem: "Instagram", telefone: "11999990002", o_que_ja_sabemos: "Atende só por WhatsApp." });

  const ini = new Date(Date.now() - 86400000).toISOString();
  await c("calls", {
    lead_id: l1.id, produto_id: p.id, inicio: ini, fim: new Date(Date.now() - 86400000 + 1500000).toISOString(), encerrada: true,
    checklist: {
      dor: { feito: true, frase: "A gente perde paciente que chama à noite" },
      impacto: { feito: true, frase: "Umas 10 consultas por mês" },
      decisor: { feito: true, frase: "Eu e meu sócio" },
      proximo_passo: { feito: true, frase: "Demonstração com o sócio" },
    },
    resumo: "Call com Dra. Camila sobre a Recepcionista de I.A.\nDor: perde pacientes que chamam à noite.\nImpacto: cerca de 10 consultas por mês.\nObjeção levantada: preço.\nPróximo passo: demonstração com o sócio.",
    dores: "\"A gente perde paciente que chama à noite\"; \"Umas 10 consultas por mês\"",
    objecoes_levantadas: ["preco"], proximo_passo: "Demonstração com o sócio", proximo_passo_em: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    resultado: "em_aberto", motivo_perda: "",
    follow_up_whatsapp: "Oi, Camila! Foi ótimo conversar ontem. Combinamos uma demonstração com seu sócio. Qualquer dúvida me chama aqui.",
    follow_up_email: "Assunto: Próximo passo\n\nOlá, Camila,\n\nObrigado pela conversa. Combinamos uma demonstração com seu sócio.\n\nAbraço",
    cartoes: [{ id: "c1", em: ini, gatilho: "Tá caro", tipo: "objecao", diga: obj[0][2], pergunte: obj[0][3], cuidado: "Desconto máximo: 10%.", util: true }],
  });
  await c("lacunas", { pergunta: "Integra com o sistema de prontuário que usamos?", status: "aberta", produto_id: p.id });
}
