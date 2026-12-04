export type Base = { id: string; criado_em: string; atualizado_em: string };

export type Produto = Base & {
  nome: string; o_que_e?: string; para_quem?: string; o_que_entrega?: string;
  preco_e_condicoes?: string; desconto_maximo?: number; garantia?: string;
  diferenciais?: string; nao_prometer?: string; exemplo?: boolean;
};

export type Objecao = Base & {
  produto_id: string; tipo: string; como_o_cliente_fala: string; resposta_aprovada: string;
  pergunta_de_volta?: string; prova_id?: string; atalho?: number; ativo: boolean; exemplo?: boolean;
};

export type Prova = Base & {
  produto_id: string; titulo: string; texto: string; fonte?: string;
  autorizada_pelo_cliente: boolean; verificada: boolean; exemplo?: boolean;
};

export type Pergunta = Base & {
  produto_id: string; item: string; pergunta: string; por_que_perguntar?: string; ordem: number; exemplo?: boolean;
};

export type Lead = Base & {
  nome: string; empresa?: string; segmento?: string; origem?: string; telefone?: string;
  o_que_ja_sabemos?: string; exemplo?: boolean;
};

export type Cartao = {
  id: string; em: string; gatilho: string; tipo: string; objecao_id?: string;
  diga: string; pergunte?: string; prova_texto?: string; cuidado?: string; util?: boolean | null;
};

export type ItemChecklist = { feito: boolean; frase: string };

export type Call = Base & {
  lead_id: string; produto_id: string; inicio: string; fim?: string; encerrada: boolean;
  checklist: Record<string, ItemChecklist>; anotacoes?: string; resumo?: string; dores?: string;
  objecoes_levantadas: string[]; proximo_passo?: string; proximo_passo_em?: string;
  resultado: "em_aberto" | "ganhou" | "perdeu"; motivo_perda?: string;
  follow_up_whatsapp?: string; follow_up_email?: string; cartoes: Cartao[]; exemplo?: boolean;
};

export type Lacuna = Base & {
  call_id?: string; produto_id?: string; pergunta: string; status: "aberta" | "respondida";
  virou?: string; exemplo?: boolean;
};

export const ITENS = [
  { k: "dor", r: "Dor" }, { k: "impacto", r: "Impacto" }, { k: "decisor", r: "Decisor" },
  { k: "orcamento", r: "Orçamento" }, { k: "prazo", r: "Prazo" },
  { k: "solucao_atual", r: "Solução atual" }, { k: "proximo_passo", r: "Próximo passo" },
];

export const TIPOS_OBJ = [
  { v: "preco", l: "Preço" }, { v: "tempo", l: "Tempo" }, { v: "autoridade", l: "Autoridade" },
  { v: "confianca", l: "Confiança" }, { v: "encaixe", l: "Encaixe" },
  { v: "concorrente", l: "Concorrente" }, { v: "tecnica", l: "Técnica" },
];

export const rotuloTipo = (v: string) => TIPOS_OBJ.find((t) => t.v === v)?.l ?? v;
