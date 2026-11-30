# Agente Acadêmico ADS · FSG

Aplicação web para o modo **Build** do Google AI Studio. O servidor Node.js usa a API Gemini para analisar materiais, responder no tutor e gerar cronogramas, simulados e flashcards. O navegador acessa a API do próprio aplicativo.

## Executar no Google AI Studio

Use este código no projeto Build conectado ao repositório. O comando de desenvolvimento é `npm run dev` e inicia o servidor Node.js, que também serve a interface. Em **Secrets**, confira se `GEMINI_API_KEY` está disponível para o servidor. O modelo padrão é `gemini-3.5-flash-lite`. Se o projeto usar outro modelo, defina `GEMINI_MODEL` com um modelo que aceite PDF e respostas estruturadas.

Se estiver usando uma cópia local para desenvolvimento, instale as dependências com `npm install` ou `bun install --frozen-lockfile`. Execute `npm test` para rodar os testes locais, `npm run lint` para verificar os tipos e `npm run build` para gerar a interface. `npm start` serve a compilação junto com a API.

## Usar

1. Abra **Google Agenda**, escolha um PDF de até 25 MB e selecione **Analisar PDF**. O Gemini retorna um resumo, tópicos e eventos identificados com a referência no material.
2. Revise títulos e datas antes de selecionar **Salvar selecionados na agenda**. Para um item sem data completa, escolha uma data antes de salvar. Um item sem horário é salvo como evento de dia inteiro. Se o material trouxer apenas conteúdo de aula, use **Distribuir um tópico por dia** com uma data de início para criar sessões de estudo.
3. A agenda fica salva no navegador. Para adicionar à sua conta Google, abra o link de cada evento e confirme na Google Agenda, ou importe o arquivo `.ics` exportado. Também é possível copiar o código de automação para o Google Apps Script.
4. Em **Criar exercícios deste PDF**, selecione tópico, dificuldade e quantidade. O simulado usa o resumo e os tópicos identificados. Também é possível gerar exercícios por disciplina diretamente em **Simulados**.
5. No **Planejador**, escolha a data da prova ou entrega. Revise a tabela proposta e use **Adicionar sessões à minha agenda** ou **Baixar sessões (.ics)** para exportar as atividades de estudo com as datas que aparecem na tabela.

O PDF é enviado ao Gemini pelo servidor. Para arquivos acima de 14 MiB, o servidor usa a Files API e tenta apagar o arquivo temporário ao terminar a análise.
