import { useState } from "react";
import { Botao, Confirmar, Painel, Titulo } from "../components/ui";
import { apagarExemplos } from "../lib/dados";

export default function Ajuda({ onMudou }: { onMudou: () => void }) {
  const [conf, setConf] = useState(false);
  return (
    <div className="max-w-3xl">
      <Titulo t="Ajuda" sub="Como o assistente funciona e o que ele não faz." />
      <div className="space-y-4">
        <Painel className="border-teal-300 bg-teal-50">
          <h2 className="font-semibold text-teal-900">A regra de ouro</h2>
          <p className="mt-1 text-sm text-teal-900">O assistente só usa o que está na Base do produto e o que o cliente disse na call. Ele nunca inventa preço, desconto, prazo, funcionalidade, garantia, cliente, número nem resultado. Prova só aparece se estiver cadastrada e marcada como verificada, e o texto vem da Base. Quando a base não cobre, o cartão avisa "não está na base: não prometa, anote e responda depois" e a pergunta vai para Lacunas.</p>
        </Painel>
        <Painel>
          <h2 className="font-semibold">Como usar</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
            <li>Na <b>Base</b>, cadastre produto, objeções (com como o cliente fala e a resposta aprovada), provas e perguntas.</li>
            <li>Em <b>Preparar call</b>, escolha o lead e imprima a folha.</li>
            <li>Em <b>Call ao vivo</b>, toque na objeção (ou use as teclas 1 a 9) ou digite o que o cliente disse e aperte Enter.</li>
            <li>Ao encerrar, revise o resumo e o follow-up, marque o resultado e salve.</li>
          </ol>
        </Painel>
        <Painel>
          <h2 className="font-semibold">O que ainda é feito à mão</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>Os cartões ao vivo usam as respostas que você aprovou. Se o texto digitado não se parece com nenhuma objeção cadastrada, vira Lacuna. A IA opcional só prepara rascunhos depois da call e precisa ser configurada em Integrações.</li>
            <li>Não há transcrição nem gravação de áudio. Você digita poucas palavras do que o cliente disse. Serve para call online, por telefone ou presencial.</li>
            <li>Treinar com material encontra trechos marcados (Objeção:, Resposta:, Prova:, Pergunta:) e frases com "?". Você aprova ficha por ficha.</li>
            <li>O resumo e o follow-up são rascunhos montados com o que foi marcado na call. Revise antes de usar. O WhatsApp abre com a mensagem pronta e você aperta enviar.</li>
            <li>Valores em R$ e percentuais só aparecem se estiverem na Base. Desconto acima do máximo é bloqueado.</li>
            <li>Este sistema tem um único acesso: não há login nem separação entre vendedores.</li>
          </ul>
        </Painel>
        <Painel>
          <h2 className="font-semibold">Dados de exemplo</h2>
          <p className="mb-3 text-sm text-slate-600">Apaga o produto, as objeções, provas, perguntas, leads, call e lacuna de exemplo. O que você cadastrou fica.</p>
          <Botao v="r" onClick={() => setConf(true)}>Apagar dados de exemplo</Botao>
        </Painel>
      </div>
      {conf && <Confirmar texto="Os dados de exemplo serão apagados de vez." onNao={() => setConf(false)} onSim={async () => { await apagarExemplos(); setConf(false); onMudou(); }} />}
    </div>
  );
}
