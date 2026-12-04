import { conexoes } from "../nucleo";

export async function prepararFollowUp(contexto: unknown) {
  const r = await conexoes.chamar("openai", { caminho: "chat/completions", metodo: "POST", corpo: {
    max_tokens: 1600, response_format: { type: "json_object" },
    messages: [{ role: "system", content: 'Prepare o resumo e follow-up da conversa em português do Brasil. Use apenas fatos, preços e condições da base e anotações. Não invente compromisso, desconto, resultado nem prova. Respeite o campo não prometer. Entregue JSON com resumo, follow_up_whatsapp e follow_up_email, todos textos. O dono revisará antes de salvar e enviar.' }, { role: "user", content: JSON.stringify(contexto) }],
  } });
  if (!r.ok || !r.dados || typeof r.dados !== "object" || !Array.isArray((r.dados as { choices?: unknown }).choices)) {
    throw new Error("A API não retornou uma resposta compatível.");
  }
  const conteudo = ((r.dados as { choices: { message?: { content?: unknown } }[] }).choices[0]?.message?.content);
  if (typeof conteudo !== "string") throw new Error("A API não retornou o texto do follow-up.");
  let j: unknown;
  try {
    j = JSON.parse(conteudo);
  } catch {
    throw new Error("A resposta da IA não veio em JSON. Tente novamente ou confira o modelo configurado.");
  }
  if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("A resposta da IA está incompleta.");
  const resposta = j as Record<string, unknown>;
  if (["resumo", "follow_up_whatsapp", "follow_up_email"].some((chave) =>
    typeof resposta[chave] !== "string" || !resposta[chave].trim() || resposta[chave].length > 6000,
  )) throw new Error("A resposta da IA está incompleta.");
  return {
    resumo: (resposta.resumo as string).trim(),
    follow_up_whatsapp: (resposta.follow_up_whatsapp as string).trim(),
    follow_up_email: (resposta.follow_up_email as string).trim(),
  };
}
