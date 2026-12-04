import { Crud, Cp } from "../components/Crud";
import { Carregando, Erro } from "../components/ui";
import { useColecao } from "../lib/dados";
import { ITENS, TIPOS_OBJ, rotuloTipo } from "../lib/tipos";
import type { Objecao, Pergunta, Produto, Prova } from "../lib/tipos";

const CP_PRODUTO: Cp[] = [
  { k: "nome", r: "Nome do produto", obr: true },
  { k: "o_que_e", r: "O que é", t: "area" },
  { k: "para_quem", r: "Para quem" },
  { k: "o_que_entrega", r: "O que entrega", t: "area" },
  { k: "preco_e_condicoes", r: "Preço e condições", t: "area", dica: "Só o que está aqui pode ser dito como preço na call." },
  { k: "desconto_maximo", r: "Desconto máximo (%)", t: "num" },
  { k: "garantia", r: "Garantia" },
  { k: "diferenciais", r: "Diferenciais", t: "area" },
  { k: "nao_prometer", r: "O que nunca dizer", t: "area" },
];

export function Oferta() {
  const c = useColecao<Produto>("produtos");
  if (c.carregando) return <Carregando />;
  return (
    <>
      {c.erro && <Erro texto={c.erro} />}
      <Crud nome="produto" vazio="Nenhum produto cadastrado. Adicione o primeiro." campos={CP_PRODUTO} itens={c.itens}
        resumo={(p) => ({ titulo: p.nome, sub: p.preco_e_condicoes, selo: p.exemplo ? "Exemplo" : undefined })}
        onSalvar={(id, d) => (id ? c.atualizar(id, d) : c.criar({ ...d, exemplo: false }))} onRemover={c.remover} />
    </>
  );
}

export function Objecoes({ pid }: { pid: string }) {
  const c = useColecao<Objecao>("objecoes");
  const pr = useColecao<Prova>("provas");
  if (c.carregando || pr.carregando) return <Carregando />;
  const campos: Cp[] = [
    { k: "tipo", r: "Tipo", t: "sel", obr: true, op: TIPOS_OBJ },
    { k: "como_o_cliente_fala", r: "Como o cliente fala", t: "area", obr: true, dica: "Separe exemplos com ponto e vírgula. É isso que o sistema usa para reconhecer a objeção." },
    { k: "resposta_aprovada", r: "Resposta aprovada", t: "area", obr: true },
    { k: "pergunta_de_volta", r: "Pergunta de volta" },
    { k: "prova_id", r: "Prova ligada", t: "sel", op: pr.itens.filter((p) => p.produto_id === pid).map((p) => ({ v: p.id, l: p.titulo + (p.verificada ? "" : " (não verificada)") })) },
    { k: "atalho", r: "Atalho de teclado (1 a 9)", t: "sel", op: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ v: String(n), l: String(n) })) },
    { k: "ativo", r: "Ativa", t: "bool" },
  ];
  const lim = (d: any) => ({ ...d, atalho: d.atalho ? Number(d.atalho) : undefined, prova_id: d.prova_id || undefined });
  return (
    <>
      {c.erro && <Erro texto={c.erro} />}
      <Crud nome="objeção" vazio="Nenhuma objeção ainda. Cadastre as que mais aparecem nas suas calls." campos={campos} padrao={{ produto_id: pid, ativo: true, tipo: "preco" }}
        itens={c.itens.filter((o) => o.produto_id === pid).sort((a, b) => (a.atalho ?? 99) - (b.atalho ?? 99))}
        resumo={(o) => ({ titulo: `${o.atalho ? o.atalho + " · " : ""}${rotuloTipo(o.tipo)}`, sub: o.resposta_aprovada, selo: o.ativo ? undefined : "Desligada", cor: "amber" })}
        onSalvar={(id, d) => (id ? c.atualizar(id, lim(d)) : c.criar({ ...lim(d), exemplo: false }))} onRemover={c.remover} />
    </>
  );
}

export function Provas({ pid }: { pid: string }) {
  const c = useColecao<Prova>("provas");
  if (c.carregando) return <Carregando />;
  const campos: Cp[] = [
    { k: "titulo", r: "Título", obr: true },
    { k: "texto", r: "Texto da prova", t: "area", obr: true, dica: "Este texto aparece exatamente assim na tela da call." },
    { k: "fonte", r: "Fonte (link, print ou documento)" },
    { k: "autorizada_pelo_cliente", r: "Autorizada pelo cliente", t: "bool" },
    { k: "verificada", r: "Verificada (só prova verificada aparece na call)", t: "bool" },
  ];
  return (
    <>
      {c.erro && <Erro texto={c.erro} />}
      <Crud nome="prova" vazio="Nenhuma prova cadastrada." campos={campos} padrao={{ produto_id: pid, verificada: false, autorizada_pelo_cliente: false }}
        itens={c.itens.filter((p) => p.produto_id === pid)}
        resumo={(p) => ({ titulo: p.titulo, sub: p.texto, selo: p.verificada ? "Verificada" : "Não aparece na call", cor: p.verificada ? "green" : "amber" })}
        onSalvar={(id, d) => (id ? c.atualizar(id, d) : c.criar({ ...d, exemplo: false }))} onRemover={c.remover} />
    </>
  );
}

export function Perguntas({ pid }: { pid: string }) {
  const c = useColecao<Pergunta>("perguntas");
  if (c.carregando) return <Carregando />;
  const campos: Cp[] = [
    { k: "item", r: "Item da descoberta", t: "sel", obr: true, op: ITENS.map((i) => ({ v: i.k, l: i.r })) },
    { k: "pergunta", r: "Pergunta", t: "area", obr: true },
    { k: "por_que_perguntar", r: "Por que perguntar" },
    { k: "ordem", r: "Ordem", t: "num" },
  ];
  return (
    <>
      {c.erro && <Erro texto={c.erro} />}
      <Crud nome="pergunta" vazio="Nenhuma pergunta de descoberta." campos={campos} padrao={{ produto_id: pid, item: "dor", ordem: 1 }}
        itens={c.itens.filter((p) => p.produto_id === pid).sort((a, b) => a.ordem - b.ordem)}
        resumo={(p) => ({ titulo: p.pergunta, sub: p.por_que_perguntar, selo: ITENS.find((i) => i.k === p.item)?.r })}
        onSalvar={(id, d) => (id ? c.atualizar(id, d) : c.criar({ ...d, exemplo: false }))} onRemover={c.remover} />
    </>
  );
}
