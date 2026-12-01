import { useRef, useState, type FormEvent } from 'react';
import { FileText, LoaderCircle, Sparkles } from 'lucide-react';
import { MAX_PDF_BYTES, type ExamEvent, type MaterialAnalysis, type MaterialEvent } from '../types/academic';
import type { RegisteredSubject, StudyMaterial } from '../utils/subjectLibrary';
import { isAcademicDate, isAcademicTime } from '../utils/academicDates';
import { readApi } from '../utils/api';

interface MaterialImportProps {
  subject?: RegisteredSubject;
  onSave: (analysis: MaterialAnalysis, fileName: string) => StudyMaterial | undefined;
  onImport: (events: ExamEvent[]) => number;
  onQuiz: (subjectId: string, materialId: string) => void;
  onPlan: (subjectId: string, materialId: string) => void;
}

const fieldClass = 'w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100';
const actionClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50';

export function MaterialImport({ subject, onSave, onImport, onQuiz, onPlan }: MaterialImportProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [material, setMaterial] = useState<StudyMaterial | undefined>(() => subject?.materials.at(-1));
  const analysis = material?.analysis;
  const [drafts, setDrafts] = useState<Array<MaterialEvent & { selected: boolean }>>(() =>
    material?.analysis.events.map((item) => ({ ...item, selected: Boolean(item.date) })) ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function openMaterial(saved: StudyMaterial) {
    setMaterial(saved);
    setDrafts(saved.analysis.events.map((item) => ({ ...item, selected: Boolean(item.date) })));
    setNotice('');
    setError('');
  }

  async function analyze(event: FormEvent) {
    event.preventDefault();
    if (!file || busy) return;
    setError('');
    setNotice('');
    if (file.size === 0 || file.size > MAX_PDF_BYTES || !/\.pdf$/i.test(file.name)) {
      setError('Selecione um PDF válido de até 25 MB.');
      return;
    }
    setBusy(true);
    setMaterial(undefined);
    setDrafts([]);
    try {
      const result = await readApi<MaterialAnalysis>(await fetch('/api/material-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf' },
        body: file,
      }));
      const saved = onSave(result, file.name);
      if (saved) {
        openMaterial(saved);
        setFile(null);
        if (fileInput.current) fileInput.current.value = '';
      } else {
        setError('O PDF não identifica a disciplina. Cadastre a matéria pelo nome e envie o arquivo nela.');
      }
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

  function importSelected(event: FormEvent) {
    event.preventDefault();
    setError('');
    const selected = drafts.filter((draft) => draft.selected);
    if (!subject || !material || !selected.length) return;
    if (selected.some((draft) => !isAcademicDate(draft.date) || !draft.title.trim() ||
      (draft.time && !isAcademicTime(draft.time)) ||
      (draft.endTime && (!isAcademicTime(draft.endTime) || !draft.time || draft.endTime <= draft.time)))) {
      setNotice('Revise o título, a data e os horários dos eventos selecionados.');
      return;
    }

    const subjectName = subject.name;
    const added = onImport(selected.map((draft) => ({
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      subjectId: subject.id,
      subjectName,
      type: draft.type,
      date: draft.date,
      time: draft.time,
      endTime: draft.endTime,
      location: draft.location,
      weight: '',
      description: [draft.description, `Fonte: ${material.name} · ${draft.evidence}`].filter(Boolean).join('\n'),
    })));
    setNotice(added === 0 ? 'Os eventos selecionados já estavam na agenda.' : `${added} ${added === 1 ? 'evento adicionado' : 'eventos adicionados'} à agenda.`);
  }

  return (
    <section id="material-import" className="mb-6 scroll-mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5" aria-labelledby="material-heading">
      <h2 id="material-heading" className="flex items-center gap-2 text-base font-semibold text-white">
        <FileText aria-hidden="true" className="h-5 w-5 text-indigo-400" /> Analisar PDF da disciplina
      </h2>
      {subject ? <p className="mt-2 text-sm text-slate-400">Matéria selecionada: {subject.name}</p>
        : <p className="mt-2 text-sm text-slate-400">Ao analisar o primeiro PDF, a matéria identificada será adicionada à biblioteca.</p>}
      {!!subject?.materials.length && (
        <label className="mt-3 block max-w-lg text-sm text-slate-300">
          PDFs analisados
          <select className={fieldClass + ' mt-1'} value={material?.id ?? ''} disabled={busy} onChange={(event) => {
            const saved = subject.materials.find((item) => item.id === event.target.value);
            if (saved) {
              openMaterial(saved);
              setFile(null);
              if (fileInput.current) fileInput.current.value = '';
            }
          }}>
            <option value="" disabled>Escolha um PDF analisado</option>
            {subject.materials.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      )}
      <form onSubmit={analyze} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm text-slate-300">
          Arquivo PDF de até 25 MB
          <input ref={fileInput} type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setMaterial(undefined);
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

      {analysis && material && subject && (
        <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
          <h3 className="font-semibold text-white">Resultado da análise</h3>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-300">{analysis.summary}</p>
          {analysis.topics.length > 0 && (
            <ul aria-label="Tópicos identificados" className="flex flex-wrap gap-2 text-xs text-indigo-200">
              {analysis.topics.map((topic, index) => <li key={index} className="rounded-lg bg-indigo-950 px-2 py-1 break-words">{topic}</li>)}
            </ul>
          )}
          {!!analysis.passages?.length && <details className="rounded-lg border border-slate-800 p-3 text-sm text-slate-300">
            <summary className="cursor-pointer text-indigo-300">Conferir trechos do PDF</summary>
            <ol className="mt-3 space-y-2">
              {analysis.passages.map((passage, i) => <li key={i}>
                <strong>Página {passage.page}</strong> · {passage.text}
              </li>)}
            </ol>
          </details>}
          <form onSubmit={importSelected} className="space-y-4">
            {analysis.subject && <p className="text-xs text-slate-400">Disciplina identificada no PDF: {analysis.subject}</p>}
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
              <button type="button" className="rounded-lg border border-indigo-500/60 px-4 py-2 text-sm font-semibold text-indigo-200 hover:bg-indigo-950 disabled:opacity-50" disabled={!analysis.summary && !analysis.topics.length}
                onClick={() => onQuiz(subject.id, material.id)}>
                Criar exercícios deste PDF
              </button>
              <button type="button" className={actionClass} disabled={!analysis.summary && !analysis.topics.length}
                onClick={() => onPlan(subject.id, material.id)}>Montar cronograma com Gemini</button>
            </div>
          </form>
        </div>
      )}
      {notice && <p role="status" className="mt-3 text-sm text-indigo-200">{notice}</p>}
    </section>
  );
}
