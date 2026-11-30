import { useState, type FormEvent } from 'react';
import { FileText, LoaderCircle, Sparkles } from 'lucide-react';
import { MAX_PDF_BYTES, type ExamEvent, type MaterialAnalysis, type MaterialEvent } from '../types/academic';
import { SUBJECTS } from '../data/fsgData';
import { academicToday, isAcademicDate, isAcademicTime } from '../utils/academicDates';
import { readApi } from '../utils/api';

interface MaterialImportProps {
  onImport: (events: ExamEvent[]) => number;
  onQuiz: (subject: string, materialContext: string) => void;
}

const fieldClass = 'w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100';
const actionClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50';

export function MaterialImport({ onImport, onQuiz }: MaterialImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<MaterialAnalysis | null>(null);
  const [subject, setSubject] = useState('');
  const [drafts, setDrafts] = useState<Array<MaterialEvent & { selected: boolean }>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [studyStart, setStudyStart] = useState('');

  async function analyze(event: FormEvent) {
    event.preventDefault();
    if (!file || busy) return;
    setError('');
    setNotice('');
    setStudyStart('');
    if (file.size === 0 || file.size > MAX_PDF_BYTES || !/\.pdf$/i.test(file.name)) {
      setError('Selecione um PDF válido de até 25 MB.');
      return;
    }
    setBusy(true);
    setAnalysis(null);
    setDrafts([]);
    try {
      const result = await readApi<MaterialAnalysis>(await fetch('/api/material-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf' },
        body: file,
      }));
      setAnalysis(result);
      setSubject(result.subject);
      setDrafts(result.events.map((item) => ({ ...item, selected: Boolean(item.date) })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível analisar o PDF.');
    } finally {
      setBusy(false);
    }
  }

  function updateDraft(index: number, changes: Partial<(typeof drafts)[number]>) {
    setNotice('');
    setDrafts((current) => current.map((draft, position) => position === index ? { ...draft, ...changes } : draft));
  }

  function createStudySchedule() {
    if (!analysis || !isAcademicDate(studyStart) || studyStart < academicToday()) return;
    const firstDay = Date.parse(studyStart);
    const sessions = analysis.topics.map((topic, index): (typeof drafts)[number] => ({
      title: `Revisar: ${topic}`,
      type: 'Sessão de estudo',
      date: new Date(firstDay + index * 86_400_000).toISOString().slice(0, 10),
      time: '',
      endTime: '',
      location: '',
      description: `Revise ${topic} usando o material e pratique com exercícios.`,
      evidence: 'Sessão sugerida a partir dos tópicos do PDF.',
      selected: true,
    }));
    setNotice('');
    setDrafts((current) => [...current.filter((item) => item.type !== 'Sessão de estudo'), ...sessions]);
  }

  function importSelected(event: FormEvent) {
    event.preventDefault();
    setError('');
    const selected = drafts.filter((draft) => draft.selected);
    if (!subject.trim() || !selected.length) return;
    if (selected.some((draft) => !isAcademicDate(draft.date) || !draft.title.trim() ||
      (draft.time && !isAcademicTime(draft.time)) ||
      (draft.endTime && (!isAcademicTime(draft.endTime) || !draft.time || draft.endTime <= draft.time)))) {
      setNotice('Revise o título, a data e os horários dos eventos selecionados.');
      return;
    }

    const subjectName = subject.trim();
    const added = onImport(selected.map((draft) => ({
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      subjectId: SUBJECTS.find((item) => item.name === subjectName)?.id ?? 'material',
      subjectName,
      type: draft.type,
      date: draft.date,
      time: draft.time,
      endTime: draft.endTime,
      location: draft.location,
      weight: '',
      description: [draft.description, `Fonte: ${file?.name ?? 'PDF'} · ${draft.evidence}`].filter(Boolean).join('\n'),
    })));
    setNotice(added === 0 ? 'Os eventos selecionados já estavam na agenda.' : `${added} ${added === 1 ? 'evento adicionado' : 'eventos adicionados'} à agenda.`);
  }

  return (
    <section id="material-import" className="mb-6 scroll-mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5" aria-labelledby="material-heading">
      <h2 id="material-heading" className="flex items-center gap-2 text-base font-semibold text-white">
        <FileText aria-hidden="true" className="h-5 w-5 text-indigo-400" /> Analisar PDF da disciplina
      </h2>
      <form onSubmit={analyze} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm text-slate-300">
          Arquivo PDF de até 25 MB
          <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setAnalysis(null);
            setDrafts([]);
            setError('');
            setNotice('');
          }} className={fieldClass + ' mt-1 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:text-slate-200'} />
        </label>
        <button type="submit" disabled={!file || busy} className={actionClass}>
          {busy ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Sparkles aria-hidden="true" className="h-4 w-4" />}
          {busy ? 'Analisando PDF…' : 'Analisar PDF'}
        </button>
      </form>
      {busy && <p role="status" className="mt-2 text-sm text-slate-400">O Gemini está lendo o material. Isso pode levar alguns instantes.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}

      {analysis && (
        <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
          <h3 className="font-semibold text-white">Resultado da análise</h3>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-300">{analysis.summary}</p>
          {analysis.topics.length > 0 && (
            <ul aria-label="Tópicos identificados" className="flex flex-wrap gap-2 text-xs text-indigo-200">
              {analysis.topics.map((topic, index) => <li key={index} className="rounded-lg bg-indigo-950 px-2 py-1 break-words">{topic}</li>)}
            </ul>
          )}
          <form onSubmit={importSelected} className="space-y-4">
            <label className="block max-w-lg text-sm text-slate-300">
              Disciplina identificada
              <input className={fieldClass + ' mt-1'} required value={subject} maxLength={200} onChange={(event) => setSubject(event.target.value)} />
            </label>
            {analysis.topics.length > 0 && (
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-xs text-slate-300">
                  Início do cronograma sugerido
                  <input type="date" className={fieldClass + ' mt-1 block'} min={academicToday()} value={studyStart}
                    onChange={(event) => setStudyStart(event.target.value)} />
                </label>
                <button type="button" className={actionClass} disabled={!isAcademicDate(studyStart) || studyStart < academicToday()}
                  onClick={createStudySchedule}>Distribuir um tópico por dia</button>
              </div>
            )}
            {drafts.length === 0 ? <p className="text-sm text-slate-400">Nenhum evento de calendário ou atividade foi encontrado neste PDF.</p> : (
              <>
                <p className="text-sm text-slate-300">Revise as datas e selecione os eventos que deseja salvar. Um evento sem horário ocupa o dia inteiro.</p>
                <div className="grid gap-3 lg:grid-cols-2">
                  {drafts.map((draft, index) => (
                    <fieldset key={index} className="min-w-0 space-y-2 rounded-xl border border-slate-700 p-3">
                      <legend className="px-1 text-xs text-indigo-300">{draft.type}</legend>
                      <label className="flex gap-2 text-sm text-slate-100">
                        <input type="checkbox" checked={draft.selected} onChange={(event) => updateDraft(index, { selected: event.target.checked })} />
                        <span className="min-w-0 break-words">{draft.title}</span>
                      </label>
                      <p className="break-words text-xs text-slate-400">{draft.evidence}</p>
                      <label className="block text-xs text-slate-300">
                        Título
                        <input className={fieldClass} required={draft.selected} value={draft.title} onChange={(event) => updateDraft(index, { title: event.target.value })} />
                      </label>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <label className="min-w-0 text-xs text-slate-300">
                          Data {draft.date ? '' : '(a confirmar)'}
                          <input type="date" className={fieldClass} required={draft.selected} value={draft.date} onChange={(event) => updateDraft(index, { date: event.target.value })} />
                        </label>
                        <label className="min-w-0 text-xs text-slate-300">
                          Início
                          <input type="time" className={fieldClass} value={draft.time} onChange={(event) => updateDraft(index, {
                            time: event.target.value,
                            endTime: event.target.value ? draft.endTime : '',
                          })} />
                        </label>
                        <label className="min-w-0 text-xs text-slate-300">
                          Fim
                          <input type="time" className={fieldClass} disabled={!draft.time} value={draft.endTime} onChange={(event) => updateDraft(index, { endTime: event.target.value })} />
                        </label>
                      </div>
                    </fieldset>
                  ))}
                </div>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {drafts.length > 0 && <button className={actionClass} disabled={!drafts.some((draft) => draft.selected)}>Salvar selecionados na agenda</button>}
              <button type="button" className="rounded-lg border border-indigo-500/60 px-4 py-2 text-sm font-semibold text-indigo-200 hover:bg-indigo-950 disabled:opacity-50" disabled={!subject.trim() || (!analysis.summary && !analysis.topics.length)}
                onClick={() => onQuiz(subject.trim(), [analysis.summary, analysis.topics.join(', ')].join('\n').slice(0, 8000))}>
                Criar exercícios deste PDF
              </button>
            </div>
          </form>
        </div>
      )}
      {notice && <p role="status" className="mt-3 text-sm text-indigo-200">{notice}</p>}
    </section>
  );
}
