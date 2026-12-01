import React, { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  BookOpen, 
  Sparkles, 
  CheckCircle2, 
  Share2, 
  Download, 
  Copy, 
  Check, 
  ExternalLink,
  Flame,
  ArrowRight,
  ListChecks
} from 'lucide-react';
import { renderMarkdown } from '../utils/markdown';
import { materialContext, type RegisteredSubject } from '../utils/subjectLibrary';
import { MaterialPicker } from './MaterialPicker';
import { createGoogleCalendarUrl, downloadIcsFile } from '../utils/calendarUtils';
import { ExamEvent } from '../types/academic';
import { academicToday, isAcademicDate } from '../utils/academicDates';
import { readApi } from '../utils/api';

interface StudyPlannerProps {
  subjects: RegisteredSubject[];
  initialSelection: { subjectId: string; materialId: string; date: string };
  onOpenSubjects: () => void;
  exams: ExamEvent[];
  onAddExams: (events: ExamEvent[]) => number;
  onNavigateToCalendar: () => void;
  onNavigateToQuiz: (subjectId: string, materialId: string) => void;
}

export const StudyPlanner: React.FC<StudyPlannerProps> = ({
  subjects,
  initialSelection,
  onOpenSubjects,
  exams,
  onAddExams,
  onNavigateToCalendar,
  onNavigateToQuiz,
}) => {
  const [subjectId, setSubjectId] = useState(initialSelection.subjectId);
  const [materialId, setMaterialId] = useState(initialSelection.materialId);
  const [examDate, setExamDate] = useState(initialSelection.date);
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [difficulties, setDifficulties] = useState('');
  const [loading, setLoading] = useState(false);
  const [planResult, setPlanResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [planSource, setPlanSource] = useState<{ subjectId: string; materialId: string }>();
  const [planEvent, setPlanEvent] = useState<ExamEvent>();
  const [sessions, setSessions] = useState<ExamEvent[]>([]);
  const [saved, setSaved] = useState(false);
  const today = academicToday();

  const examPresets = exams.filter(({ date, type }) => date >= today && type !== 'Sessão de estudo').slice(0, 6);
  const subject = subjects.find((item) => item.id === subjectId);
  const material = subject?.materials.find((item) => item.id === materialId);
  const validMaterial = material && (material.analysis.summary || material.analysis.topics.length);

  const handleGeneratePlan = async () => {
    if (loading || !subject || !material || !validMaterial) return;
    if (!isAcademicDate(examDate) || examDate < today) {
      setError('Escolha uma data final a partir de hoje.');
      return;
    }
    setError('');
    setLoading(true);
    setPlanResult(null);
    setSaved(false);

    try {
      const response = await fetch('/api/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.name,
          examDate,
          availableHoursPerDay: hoursPerDay,
          materialContext: materialContext(material),
          difficulties,
        }),
      });

      const data = await readApi<{ plan: string; sessions: Array<{ date: string; topic: string; activity: string; goal: string }> }>(response);
      setSessions(data.sessions.map(session => ({
        id: crypto.randomUUID(),
        subjectId: subject.id,
        subjectName: subject.name,
        title: session.topic,
        type: 'Sessão de estudo',
        date: session.date,
        time: '',
        location: '',
        weight: '',
        description: session.activity + '\nMeta: ' + session.goal + '\nFonte: ' + material.name,
      })));
      setPlanEvent(exams.find((event) => event.subjectName === subject.name && event.date === examDate && event.type !== 'Sessão de estudo'));
      setPlanSource({ subjectId: subject.id, materialId: material.id });
      setPlanResult(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar plano.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyMarkdown = () => {
    if (!planResult) return;
    navigator.clipboard.writeText(planResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Page Title */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
          <Calendar className="h-4 w-4" />
          <span>Planejador Acadêmico de ADS</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Cronograma de Estudos em Tabela
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          Selecione um PDF analisado e a data final. O Gemini monta sessões de estudo com base no conteúdo desse material.
        </p>
      </div>

      {/* Preset Quick Buttons */}
      {examPresets.length > 0 && <div className="mb-6 bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
        <span className="text-xs font-medium text-slate-400 block mb-2">
          ⚡ Próximos eventos da sua agenda
        </span>
        <div className="flex flex-wrap gap-2">
          {examPresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => {
                const registered = subjects.find((item) => item.name === preset.subjectName);
                if (registered?.id !== subjectId) {
                  setSubjectId(registered?.id ?? '');
                  setMaterialId('');
                }
                setExamDate(preset.date);
                setDifficulties('');
              }}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 hover:border-indigo-500/50 border border-slate-700 text-slate-200 transition flex items-center gap-1.5"
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>{preset.title}</span>
            </button>
          ))}
        </div>
      </div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Configuration Panel (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
            <BookOpen className="h-4 w-4 text-indigo-400" />
            Parâmetros do Seu Estudo
          </h2>

          <MaterialPicker subjects={subjects} subjectId={subjectId} materialId={materialId}
            onSubjectChange={(id) => { setSubjectId(id); setMaterialId(''); }}
            onMaterialChange={setMaterialId} onOpenSubjects={onOpenSubjects} disabled={loading} />

          {/* Exam Date */}
          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Data final do cronograma
            </label>
            <input
              type="date"
              aria-label="Data final do cronograma"
              min={today}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
            />
            <p className="text-[11px] text-amber-400/90 mt-1">
              Use um prazo conhecido ou escolha até quando quer estudar.
            </p>
          </div>

          {/* Hours per day */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-medium text-slate-300">
                Horas diárias de estudo dedicadas
              </label>
              <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                {hoursPerDay}h / dia
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="6"
              step="0.5"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(parseFloat(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 px-1">
              <span>1h (Rápido)</span>
              <span>2h (Recomendado)</span>
              <span>4h+ (Intensivo)</span>
            </div>
          </div>

          {/* Difficulties */}
          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Tópicos de maior dificuldade / Foco prioritário
            </label>
            <textarea
              rows={3}
              maxLength={800}
              value={difficulties}
              onChange={(e) => setDifficulties(e.target.value)}
              placeholder="Ex: Não entendi direito a 3FN, tenho dificuldade com subqueries e transações..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGeneratePlan}
            disabled={loading || !validMaterial || !isAcademicDate(examDate) || examDate < today}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Montando tabela no AI Studio...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <span>Gerar Cronograma em Tabela</span>
              </>
            )}
          </button>
        </div>

        {/* Results Area (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          {planResult && planSource ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              {/* Header Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span className="font-semibold text-white text-sm">
                    Plano Personalizado Concluído
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyMarkdown}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs flex items-center gap-1.5 transition"
                    title="Copiar markdown"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                  </button>

                  {planEvent && <a
                    href={createGoogleCalendarUrl(planEvent)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Abrir prazo no Google Agenda</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>}
                </div>
              </div>

              {/* Rendered Markdown with enhanced table styling */}
              <div 
                className="mt-4 prose prose-invert prose-sm max-w-none prose-table:border prose-table:border-slate-800 prose-th:bg-slate-800/80 prose-th:text-indigo-300 prose-th:p-2.5 prose-td:p-2.5 prose-td:border-b prose-td:border-slate-800 leading-relaxed overflow-x-auto"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(planResult),
                }}
              />

              {/* Next Steps Buttons */}
              <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap gap-2.5">
                <button
                  onClick={() => onNavigateToQuiz(planSource.subjectId, planSource.materialId)}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition"
                >
                  <ListChecks className="h-4 w-4 text-indigo-400" />
                  <span>Gerar simulado deste PDF</span>
                </button>

                <button
                  onClick={() => downloadIcsFile(sessions)}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition"
                >
                  <Download className="h-4 w-4 text-emerald-400" />
                  <span>Baixar sessões (.ics)</span>
                </button>

                <button
                  disabled={saved}
                  onClick={() => { onAddExams(sessions); setSaved(true); }}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-70"
                >
                  {saved ? 'Sessões na agenda' : 'Adicionar sessões à minha agenda'}
                </button>

                <button
                  onClick={onNavigateToCalendar}
                  className="px-3 py-2 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800/50 text-xs font-medium flex items-center gap-1.5 transition ml-auto"
                >
                  <span>Ver Todos os Lembretes</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/50 border border-slate-800 border-dashed rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[380px]">
              <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3">
                <Calendar className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-white">
                Seu cronograma em tabela aparecerá aqui
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Selecione um PDF e defina a data final para receber as sessões sugeridas.
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs text-indigo-400/80 font-medium bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                <Clock className="h-3.5 w-3.5" />
                <span>Sessões sugeridas a partir do PDF</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
