import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  Calendar, 
  CheckSquare, 
  HelpCircle, 
  Copy, 
  Check, 
  Trash2,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { renderMarkdown } from '../utils/markdown';
import { ChatMessage, ExamEvent } from '../types/academic';
import { readApi } from '../utils/api';
import { materialContext, type RegisteredSubject } from '../utils/subjectLibrary';

interface ChatTutorProps {
  subjects: RegisteredSubject[];
  exams: ExamEvent[];
  onOpenSubjects: () => void;
}

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  content: `### 🎓 Olá! Sou o Agente Acadêmico de ADS da FSG
**Projeto desenvolvido no Google AI Studio | Curso de ADS - FSG**  
*Desenvolvido por Davi Chidem, Guilherme Matte e João*

Cadastre suas matérias e envie os PDFs das aulas em **Matérias** para usar o conteúdo real nos seus estudos.

#### 📌 O que posso fazer por você:
* 📖 **Explicar conceitos difíceis** de forma simples, com analogias e exemplos em código.
* 📅 **Montar planos e cronogramas de estudo em tabela** para suas provas e trabalhos.
* 📝 **Criar simulados interativos** com gabarito comentado para fixação.
* ⏰ **Alertar sobre datas importantes** e preparar lembretes para o **Google Agenda**.

> 💡 **Dica importante:** Minha diretriz de projeto é **nunca inventar datas**. Sempre que pedir um cronograma, informe a data exata da sua prova!`,
  timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
};

export const ChatTutor: React.FC<ChatTutorProps> = ({ 
  subjects,
  exams,
  onOpenSubjects,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const subject = subjects.find((item) => item.id === subjectId);
  const [materialId, setMaterialId] = useState('');
  const material = subject?.materials.find(item => item.id === materialId);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestedPrompts = [
    {
      label: 'Como organizar a revisão do material selecionado?',
      icon: Calendar,
      category: 'Cronograma',
    },
    {
      label: 'Faça perguntas sobre o material selecionado.',
      icon: CheckSquare,
      category: 'Simulado',
    },
    {
      label: 'Quais são as minhas provas e datas importantes deste mês?',
      icon: Sparkles,
      category: 'Datas',
    },
    {
      label: 'Explique os principais conceitos do material selecionado.',
      icon: HelpCircle,
      category: 'Conceito',
    },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const messageContent = (textToSend || input).trim();
    if (!messageContent || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageContent,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.slice(-40).map((m) => ({ role: m.role, content: m.content.slice(0, 24_000) })),
          userContext: {
            subjectFilter: subject?.name,
            materialContext: material ? materialContext(material) : undefined,
            calendarEvents: exams.filter(event => !subject || event.subjectId === subject.id || event.subjectName === subject.name).map(({ title, subjectName, date, time }) => ({ title, subjectName, date, time })),
          },
        }),
      });

      const data = await readApi<{ reply: string }>(response);
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setMessages(messages);
      setInput(messageContent);
      setError(err instanceof Error ? err.message : 'Falha ao consultar o tutor.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setError('');
  };

  return (
    <div className="flex flex-col min-h-[38rem] h-[calc(100dvh-5rem)] max-w-6xl mx-auto px-4 py-4">
      {/* Header Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 sm:p-4 mb-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
            <Bot className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
              Tutor Acadêmico ADS
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Gemini
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              {material ? `Material de referência: ${material.name}` : 'Selecione uma matéria para usar o PDF mais recente.'}
            </p>
          </div>
        </div>

        {/* Quick Discipline Filter & Clear */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            aria-label="Disciplina do tutor"
            value={subjectId}
            disabled={isLoading}
            onChange={(e) => {
              const selected = subjects.find(item => item.id === e.target.value);
              setSubjectId(e.target.value);
              setMaterialId(selected?.materials.at(-1)?.id ?? '');
              setMessages([INITIAL_WELCOME_MESSAGE]);
              setError('');
            }}
            className="min-w-0 text-xs bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500 flex-1 sm:flex-initial"
          >
            <option value="">Minha agenda</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {subject && <select aria-label="PDF do tutor" disabled={isLoading} value={materialId}
            className="min-w-0 max-w-48 rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs text-white"
            onChange={e => { setMaterialId(e.target.value); setMessages([INITIAL_WELCOME_MESSAGE]); setError(''); }}>
            <option value="">Selecione um PDF</option>
            {subject.materials.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>}

          <button
            onClick={clearChat}
            disabled={isLoading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800 transition"
            title="Limpar histórico da conversa"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 sm:pr-2 custom-scrollbar">
        {messages.map((message) => {
          const isUser = message.role === 'user';
          return (
            <div
              key={message.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="h-8 w-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="h-4 w-4 text-indigo-300" />
                </div>
              )}

              <div
                className={`group relative max-w-[90%] sm:max-w-[82%] rounded-2xl p-4 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 rounded-tr-none'
                    : 'bg-slate-900 border border-slate-800 text-slate-100 shadow-sm rounded-tl-none'
                }`}
              >
                {/* Message Header */}
                <div className="flex items-center justify-between gap-4 mb-2 pb-1 border-b border-white/10 text-[11px] opacity-80">
                  <span className="font-medium">
                    {isUser ? 'Você (Aluno FSG)' : 'Tutor ADS · FSG'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{message.timestamp}</span>
                    <button
                      onClick={() => handleCopy(message.id, message.content)}
                      className="opacity-100 sm:opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-white transition p-0.5 rounded"
                      title="Copiar texto"
                    >
                      {copiedId === message.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Message Content rendered with Markdown */}
                <div 
                  className="prose prose-invert prose-sm max-w-none break-words leading-relaxed overflow-x-auto"
                  dangerouslySetInnerHTML={{
                    __html: renderMarkdown(message.content),
                  }}
                />


              </div>

              {isUser && (
                <div className="h-8 w-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0 mt-1">
                  <User className="h-4 w-4 text-indigo-300" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="h-8 w-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0">
              <Bot className="h-4 w-4 text-indigo-300 animate-pulse" />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-slate-400 text-xs flex items-center gap-3">
              <div className="flex gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.3s]"></span>
                <span className="h-2 w-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.15s]"></span>
                <span className="h-2 w-2 rounded-full bg-indigo-400 animate-bounce"></span>
              </div>
              <span>Preparando a resposta…</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Suggestions (Mandatory examples from action plan) */}
      <div className="my-2 pt-2 border-t border-slate-800/80">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-indigo-400" />
            Perguntas sugeridas do plano de ação:
          </span>
          <span className="text-[10px] text-slate-400 hidden sm:inline">
            Clique em qualquer opção para enviar instantaneamente
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {suggestedPrompts.map((sp, idx) => {
            const Icon = sp.icon;
            return (
              <button
                key={idx}
                onClick={() => handleSend(sp.label)}
                disabled={isLoading}
                className="text-left text-xs bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-indigo-500/50 rounded-lg p-2.5 transition flex items-center gap-2 group text-slate-300 hover:text-white"
              >
                <div className="h-6 w-6 rounded bg-indigo-950/60 border border-indigo-800/60 flex items-center justify-center shrink-0 group-hover:border-indigo-500">
                  <Icon className="h-3.5 w-3.5 text-indigo-400" />
                </div>
                <span className="truncate flex-1 font-medium">{sp.label}</span>
                <ArrowRight className="h-3 w-3 text-slate-400 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition" />
              </button>
            );
          })}
        </div>
      </div>

      {error && <p className="mb-2 text-sm text-rose-300" role="alert">{error}</p>}
      <button type="button" onClick={onOpenSubjects} className="mb-2 self-start text-sm text-indigo-300 hover:underline">
        Enviar PDF em Matérias
      </button>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="relative bg-slate-900 border border-slate-800 rounded-xl p-1.5 focus-within:border-indigo-500 shadow-lg transition"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Mensagem ao tutor"
            value={input}
            maxLength={24000}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              subject
                ? `Tire dúvidas sobre ${subject.name} ou peça um simulado...`
                : 'Pergunte sobre matérias de ADS, cronogramas de provas, simulados ou conceitos...'
            }
            disabled={isLoading}
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition"
          >
            <Send className="h-4 w-4 mr-1.5" />
            <span>Enviar</span>
          </button>
        </div>
      </form>
    </div>
  );
};
