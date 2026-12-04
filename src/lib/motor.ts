import type { Call, Cartao, Lead, Objecao, Pergunta, Produto, Prova } from "./tipos";
import { ITENS, rotuloTipo } from "./tipos";

export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const PARADAS = new Set(["para", "como", "isso", "esse", "essa", "mais", "muito", "nao", "uma", "que", "com", "mas", "por", "tem", "ter", "ser", "voce", "preciso", "agora", "estou", "esta", "vamos", "quero"]);
const pal = (s: string) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !PARADAS.has(w));

export function acharObjecao(texto: string, objs: Objecao[]) {
  const t = norm(texto), tp = new Set(pal(texto));
  let melhor: Objecao | undefined, pontos = 0;
  for (const o of objs) {
    let p = 0;
    for (const ex of o.como_o_cliente_fala.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
      if (t.includes(norm(ex))) p += 5;
      for (const w of pal(ex)) if (tp.has(w)) p += 1;
    }
    if (p > pontos) { pontos = p; melhor = o; }
  }
  return melhor;
}

const COMPRA = /como (eu )?pago|quando (a gente )?(come[cç]a|inicia)|como (eu )?assino|como contrat|manda o contrato|link de pagamento|pode (me )?mandar a proposta/i;

function conferir(txt: string, permitido: string, max: number) {
  const ok = norm(permitido).replace(/\s/g, "");
  let barrou = false;
  const troca = () => { barrou = true; return "confirme o valor na base"; };
  let out = txt.replace(/R\$\s?[\d.,]+/g, (m) => (ok.includes(norm(m).replace(/\s/g, "")) ? m : troca()));
  out = out.replace(/(\d+(?:,\d+)?)\s?%/g, (m, n) => {
    const existe = ok.includes(norm(m).replace(/\s/g, ""));
    const acima = /desconto/i.test(txt) && parseFloat(String(n).replace(",", ".")) > max;
    return existe && !acima ? m : troca();
  });
  return { texto: out, barrou };
}

export function gerarCartao(a: { gatilho: string; objecaoId?: string; produto: Produto; objecoes: Objecao[]; provas: Prova[] }) {
  const { gatilho, produto, objecoes, provas } = a;
  const max = produto.desconto_maximo ?? 0;
  const base = { gatilho, util: null as boolean | null };
  if (!a.objecaoId && COMPRA.test(gatilho)) {
    return { cartao: { ...base, tipo: "sinal_de_compra", diga: "Sinal de compra. Pare de argumentar e proponha o próximo passo.", pergunte: "Quer que eu te explique agora como funciona para começar?", cuidado: "Só fale de valores e condições que estão na base." } };
  }
  const o = a.objecaoId ? objecoes.find((x) => x.id === a.objecaoId) : acharObjecao(gatilho, objecoes);
  if (!o) {
    return { cartao: { ...base, tipo: "nada", diga: "Não está na base: não prometa, anote e responda depois.", cuidado: "Essa pergunta foi para a lista de Lacunas." }, lacuna: gatilho };
  }
  const permitido = `${produto.preco_e_condicoes ?? ""} ${produto.garantia ?? ""} ${o.resposta_aprovada} ${o.pergunta_de_volta ?? ""}`;
  const d = conferir(o.resposta_aprovada, permitido, max);
  const p = conferir(o.pergunta_de_volta ?? "", permitido, max);
  const prova = provas.find((x) => x.id === o.prova_id && x.verificada);
  const avisos: string[] = [];
  if (o.tipo === "preco" || /desconto|abaixar|melhor pre[cç]o/i.test(gatilho))
    avisos.push(max > 0 ? `Desconto máximo: ${max}%.` : "Não há desconto liberado na base.");
  if (o.tipo === "confianca" && produto.nao_prometer) avisos.push(produto.nao_prometer);
  if (d.barrou || p.barrou) avisos.push("Um valor foi trocado por não estar na base.");
  return {
    cartao: {
      ...base, tipo: "objecao", objecao_id: o.id, diga: d.texto, pergunte: p.texto || undefined,
      prova_texto: prova?.texto, cuidado: avisos.join(" ") || undefined,
    } as Omit<Cartao, "id" | "em">,
  };
}

export function preparar(lead: Lead, produto: Produto, perguntas: Pergunta[], objecoes: Objecao[], provas: Prova[]) {
  const sabe = norm(lead.o_que_ja_sabemos ?? "");
  const lista = [...perguntas].sort((x, y) => x.ordem - y.ordem);
  const conhecidos = (i: string) => { const r = ITENS.find((t) => t.k === i)?.r ?? i; return sabe.includes(norm(r)); };
  const escolhidas = [...lista.filter((q) => !conhecidos(q.item)), ...lista.filter((q) => conhecidos(q.item))].slice(0, 5);
  const ativas = objecoes.filter((o) => o.ativo).sort((x, y) => (x.atalho ?? 99) - (y.atalho ?? 99));
  return {
    abertura: `Oi, ${lead.nome.split(" ")[0]}! Queria entender como a ${lead.empresa || "sua empresa"}${lead.segmento ? ` (${lead.segmento})` : ""} cuida disso hoje, para ver se ${produto.nome} faz sentido.`,
    perguntas: escolhidas, objecoes: ativas.slice(0, 2), prova: provas.find((x) => x.verificada),
    proximo: "Marcar uma demonstração curta com quem decide.",
  };
}

const dataBR = (iso: string) => { const d = new Date(iso); return d.toLocaleDateString("pt-BR"); };

export function rascunho(call: Call, lead: Lead | undefined, produto: Produto | undefined) {
  const cl = call.checklist, nome = lead?.nome ?? "cliente", prim = nome.split(" ")[0];
  const f = (k: string) => (cl[k]?.feito && cl[k].frase ? cl[k].frase : "");
  const dores = [f("dor"), f("impacto")].filter(Boolean).map((x) => `"${x}"`).join("; ");
  const objs = [...new Set(call.objecoes_levantadas)].map(rotuloTipo);
  const passo = call.proximo_passo || "Marcar uma conversa de continuação";
  const data = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const resumo = [
    `Call com ${nome}${lead?.empresa ? ` (${lead.empresa})` : ""} sobre ${produto?.nome ?? "o produto"}, em ${dataBR(call.inicio)}.`,
    f("dor") ? `Dor: "${f("dor")}".` : "Dor ainda não identificada.",
    [f("impacto") && `Impacto: ${f("impacto")}`, f("orcamento") && `Orçamento: ${f("orcamento")}`, f("prazo") && `Prazo: ${f("prazo")}`].filter(Boolean).join(". ") || "Impacto, orçamento e prazo não foram levantados.",
    objs.length ? `Objeções levantadas: ${objs.join(", ")}.` : "Nenhuma objeção levantada.",
    `Próximo passo: ${passo}.`,
  ].join("\n");
  const ref = f("dor") ? ` Você comentou que "${f("dor")}".` : "";
  return {
    resumo, dores, proximo_passo: passo, proximo_passo_em: call.proximo_passo_em || data,
    follow_up_whatsapp: `Oi, ${prim}! Foi ótimo conversar hoje.${ref} Combinamos: ${passo}. Qualquer dúvida me chama por aqui.`,
    follow_up_email: `Assunto: Próximo passo da nossa conversa\n\nOlá, ${prim},\n\nObrigado pela conversa de hoje.${ref}\n\nCombinamos: ${passo}.\n\nFico à disposição.\nAbraço`,
  };
}
