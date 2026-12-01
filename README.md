# Agente Acadêmico ADS · FSG

Aplicação web para o modo **Build** do Google AI Studio. O servidor Node.js usa a API Gemini para analisar materiais, responder no tutor e gerar cronogramas, simulados e flashcards. O navegador acessa a API do próprio aplicativo.

## Executar no Google AI Studio

Use este código no projeto Build conectado ao repositório. O comando de desenvolvimento é `npm run dev` e inicia o servidor Node.js, que também serve a interface. Em **Secrets**, confira se `GEMINI_API_KEY` está disponível para o servidor. O modelo padrão é `gemini-3.5-flash-lite`. Se o projeto usar outro modelo, defina `GEMINI_MODEL` com um modelo que aceite PDF e respostas estruturadas.

Se estiver usando uma cópia local para desenvolvimento, instale as dependências com `npm install` ou `bun install --frozen-lockfile`. Execute `npm test` para rodar os testes locais, `npm run lint` para verificar os tipos e `npm run build` para gerar a interface. `npm start` serve a compilação junto com a API.

## Usar

1. Abra **Matérias**, envie um PDF de aula de até 25 MB para cadastrar a disciplina identificada. Para nomeá-la você mesmo, use **Adicionar matéria** antes do envio. O Gemini retorna o resumo, os tópicos e os eventos ou atividades que encontrou no documento.
2. Revise cada item antes de usar **Salvar selecionados na agenda**. Quando o PDF não traz uma data completa, confirme a data no formulário. Um item sem horário ocupa o dia inteiro.
3. Em **Montar cronograma com Gemini**, indique a data final de estudo. Confira as sessões sugeridas e use **Adicionar sessões à minha agenda** ou **Baixar sessões (.ics)**. Para prazos já registrados na agenda, o Planejador pode usar a data existente.
4. Selecione **Criar exercícios deste PDF** e escolha a quantidade e a dificuldade. Os exercícios e flashcards usam o resumo, os tópicos e os trechos extraídos da aula selecionada.
5. Na **Google Agenda**, use o link do evento para confirmar na sua conta Google ou exporte um arquivo `.ics` para importar vários eventos.

As matérias, os resultados da análise e os eventos da agenda ficam no navegador em que foram salvos. **Remover** apaga a matéria, suas análises e os eventos vinculados na agenda do aplicativo após confirmação.

O PDF é enviado ao Gemini pelo servidor. Para arquivos acima de 14 MiB, o servidor usa a Files API e tenta apagar o arquivo temporário ao terminar a análise.
