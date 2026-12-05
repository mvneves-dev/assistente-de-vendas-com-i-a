# Assistente de vendas

> **Aplicação online:** [https://mvneves-dev.github.io/assistente-de-vendas-com-i-a/](https://mvneves-dev.github.io/assistente-de-vendas-com-i-a/)

**Uma mesa de vendas consultivas que orienta conversas com respostas aprovadas, registra compromissos e prepara follow-ups revisáveis.**

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.19-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-CDN-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![date-fns](https://img.shields.io/badge/date--fns-3.6.0-770C56)](https://date-fns.org/)

## O problema e a solução

Em vendas consultivas, o vendedor precisa conduzir descoberta, tratar objeções sem prometer o que a empresa não oferece e registrar um próximo passo concreto. Essas informações costumam ficar espalhadas entre anotações, memória individual e CRM; isso dificulta manter a consistência da oferta e acompanhar retornos.

O sistema organiza a preparação e o registro da call em um único fluxo. A equipe cadastra oferta, perguntas, objeções e provas; prepara um roteiro por lead; durante a conversa, seleciona uma objeção ou registra o que ouviu para receber um cartão baseado na base aprovada; e, ao encerrar, registra resultado e compromisso. O follow-up pode ser rascunhado por uma API de IA configurada pelo próprio usuário, mas sempre passa por revisão antes de salvar ou abrir o WhatsApp.

## Arquitetura e decisões técnicas

- **Local-first:** `src/nucleo.ts` centraliza coleções no `localStorage`, com namespace próprio. `src/lib/dados.ts` expõe hooks de coleção e atualiza os dados quando recebe `StorageEvent` de outra aba. A aplicação não precisa de servidor para os fluxos locais.
- **Domínio separado da interface:** `src/lib/motor.ts` implementa reconhecimento determinístico de objeções, geração de cartões, roteiro e rascunho local; `src/lib/ia.ts` isola a etapa opcional de geração assistida. `src/telas/` organiza os fluxos e `src/components/` concentra componentes reutilizados.
- **Modelagem TypeScript:** `src/lib/tipos.ts` representa produtos, leads, objeções, provas, perguntas, calls, cartões e lacunas, incluindo seus estados e relações por identificador.
- **IA sem lock-in:** `src/nucleo.ts` envia mensagens por `fetch` ao endpoint compatível com OpenAI `/v1/chat/completions`. URL Base, modelo e chave vêm das configurações locais ou de variáveis Vite; o adaptador não fixa o fornecedor.
- **Limites e revisão humana:** os cartões ao vivo não dependem de geração por IA e usam apenas respostas e provas cadastradas. Provas não verificadas não aparecem; valores e percentuais fora da oferta são bloqueados. Resumos e mensagens gerados são rascunhos; não existe envio automático.
- **Dados e credenciais no navegador:** os registros e a chave da API ficam em `localStorage`, sem criptografia. Não há login, isolamento por vendedor, sincronização entre dispositivos, gravação/transcrição de áudio ou integração de CRM nesta versão.

```mermaid
flowchart LR
  V[Vendedor] --> UI[React: Início, Preparar, Ao vivo, Calls, Base e Lacunas]
  UI --> DOM[Regras determinísticas em src/lib/motor.ts]
  DOM --> BASE[Base aprovada: oferta, objeções, provas e perguntas]
  UI --> DADOS[Hooks de coleção em src/lib/dados.ts]
  DADOS --> N[src/nucleo.ts]
  N --> LS[(localStorage)]
  LS -- StorageEvent entre abas --> DADOS
  UI --> IA[src/lib/ia.ts: follow-up opcional]
  IA --> N
  N -->|fetch chat completions| API[OpenAI, Groq, OpenRouter ou Ollama compatível]
  UI -->|abre texto para revisão| WA[WhatsApp via wa.me]
```

## Funcionalidades e fluxos principais

| Tela / módulo | Entrega no fluxo de vendas |
|---|---|
| **Início** | Indicadores de calls, retornos próximos, lacunas, compromissos registrados e objeções mais ouvidas; encaminha para preparar a próxima conversa ou configurar a API. |
| **Preparar call** | Seleciona lead e produto e monta abertura, até cinco perguntas de descoberta, objeções prováveis, prova verificada e próximo passo sugerido; permite cadastrar leads e imprimir a folha. |
| **Call ao vivo** | Mantém cronômetro e checklist de descoberta; gera cartões a partir de objeções configuradas ou texto digitado, registra utilidade e cria lacunas quando a base não reconhece a pergunta. Não grava nem transcreve áudio. |
| **Calls / Depois da call** | Filtra histórico por lead, produto, resultado e período. A tela de revisão registra resumo, dores, resultado, motivo da perda e próximo passo; também prepara texto para WhatsApp e e-mail. |
| **Base do produto** | Mantém oferta e limites, objeções e respostas aprovadas, provas com autorização/verificação, perguntas ordenadas e fichas extraídas manualmente de materiais colados. Cada ficha só entra na base após aprovação; provas entram como não verificadas. |
| **Lacunas** | Reúne perguntas que não estavam cobertas e permite transformá-las em objeção, pergunta técnica ou ajuste da oferta. |
| **Integrações / API** | Salva chave, URL Base e modelo, com teste de conexão. A IA é opcional e atua somente no rascunho pós-call. |
| **Ajuda** | Explica limites, fluxo recomendado e remoção seletiva de registros de demonstração. |

O atalho “HubSpot” não é uma integração ativa: leads e calls são locais. A aplicação abre o WhatsApp com mensagem pronta, mas a pessoa usuária revisa e envia.

## Stack tecnológica

| Tecnologia | Versão / papel | Justificativa |
|---|---|---|
| React | 18.3.1 | Componentes funcionais, telas e estado da aplicação. |
| TypeScript | 5.6.3 | Modelos de domínio e contratos entre telas, motor e persistência. |
| Vite | 5.4.19 | Servidor de desenvolvimento e build estático. |
| Tailwind CSS | CDN via `index.html` | Estilização utilitária responsiva sem pipeline CSS próprio. |
| date-fns | 3.6.0 | Datas e filtros de calls, com apresentação local. |
| lucide-react | 0.462.0 | Ícones da navegação e das ações. |
| API de chat compatível com OpenAI | Configurável | Geração opcional de texto sem dependência do SDK de um fornecedor específico. |

O manifesto declara também `recharts`, `react-router-dom`, `clsx` e `tailwind-merge`; não há uso identificado desses pacotes nos fluxos atuais.

## Estrutura do projeto

```text
src/
├── App.tsx                    # Navegação, inicialização dos exemplos e composição das telas
├── main.tsx                   # Ponto de entrada React
├── nucleo.ts                  # Persistência local, arquivos e adaptador HTTP de chat
├── vite-env.d.ts              # Tipos do ambiente Vite
├── components/
│   ├── Crud.tsx               # Formulários de cadastro e edição
│   └── ui.tsx                 # Botões, painéis, avisos e modais
├── lib/
│   ├── dados.ts               # Hooks de coleção, carga e limpeza de exemplos
│   ├── ia.ts                  # Prompt e validação dos rascunhos pós-call
│   ├── motor.ts               # Regras de objeção, cartões, roteiro e rascunho local
│   └── tipos.ts               # Entidades, estados e categorias do domínio
└── telas/
    ├── Ajuda.tsx
    ├── AoVivo.tsx
    ├── Base.tsx
    ├── BaseListas.tsx
    ├── Calls.tsx
    ├── Depois.tsx
    ├── Inicio.tsx
    ├── Integracoes.tsx
    ├── Lacunas.tsx
    ├── Preparar.tsx
    ├── Sessao.tsx
    └── Treinar.tsx
```

## Como executar localmente

Requer Node.js 20 ou superior. Substitua `<URL-DO-REPOSITORIO>` pelo endereço deste repositório:

```bash
git clone <URL-DO-REPOSITORIO>
cd assistente-de-vendas-com-i-a
npm install
npm run dev
```

A aplicação pode ser usada sem configurar IA. Para gerar follow-ups com um provedor compatível, preencha os campos em **Integrações / API** ou copie `.env.example` para `.env.local` e configure:

```dotenv
VITE_OPENAI_API_KEY=sua-chave
VITE_OPENAI_BASE_URL=https://api.groq.com/openai/v1
VITE_OPENAI_MODEL=nome-do-modelo-disponivel-na-sua-conta
```

Use um modelo atualmente disponível na conta do provedor. Para Ollama, informe `http://localhost:11434/v1`, o nome de um modelo instalado e deixe a chave vazia. Variáveis `VITE_*` são incluídas no código entregue ao navegador; não coloque segredos de produção nelas nem as publique no repositório.

```bash
npm run build
```

O build gera `dist/` para hospedagem estática. Os registros ficam no navegador e na origem usados; apagar os dados do site remove-os. Dados de versões anteriores com outro identificador local não são migrados automaticamente.

## Roadmap

1. **Testes de domínio:** adicionar Vitest para correspondência de objeções, bloqueio de valores não aprovados e preparação de roteiro/follow-up.
2. **Camada de repositório:** formalizar o contrato de persistência e criar uma implementação Supabase/PostgreSQL sem acoplar consultas às telas.
3. **CRM com controle:** implementar integração opcional com HubSpot ou outro CRM, exibindo origem e prévia dos dados e exigindo confirmação antes de gravar atualizações.
4. **Prontidão multiusuário:** adicionar autenticação, isolamento por organização e pipeline CI/CD com validação automatizada.
