import { useState, type FormEvent } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import type { MaterialAnalysis, ExamEvent } from '../types/academic';
import type { RegisteredSubject, StudyMaterial } from '../utils/subjectLibrary';
import { MaterialImport } from './MaterialImport';

interface SubjectLibraryProps {
  subjects: RegisteredSubject[];
  onCreate: (name: string) => RegisteredSubject;
  onRemove: (subject: RegisteredSubject) => void;
  onSaveMaterial: (subjectId: string, material: StudyMaterial) => void;
  onImport: (events: ExamEvent[]) => number;
  onQuiz: (subjectId: string, materialId: string) => void;
  onPlan: (subjectId: string, materialId: string) => void;
}

export function SubjectLibrary({ subjects, onCreate, onRemove, onSaveMaterial, onImport, onQuiz, onPlan }: SubjectLibraryProps) {
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [removing, setRemoving] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const selected = subjects.find((subject) => subject.id === subjectId);
  const pendingRemoval = subjects.find((subject) => subject.id === removing);

  function createSubject(rawName: string) {
    const subject = onCreate(rawName);
    setSubjectId(subject.id);
    setNotice(`Matéria selecionada: ${subject.name}.`);
    return subject;
  }

  function addSubject(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    createSubject(name);
    setName('');
    document.getElementById('material-import')?.scrollIntoView({ block: 'nearest' });
  }

  function saveAnalysis(analysis: MaterialAnalysis, fileName: string) {
    const destination = selected ?? (analysis.subject.trim() ? createSubject(analysis.subject) : undefined);
    if (!destination) return;
    const material = { id: crypto.randomUUID(), name: fileName, analysis };
    onSaveMaterial(destination.id, material);
    return material;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
        <BookOpen aria-hidden="true" className="h-6 w-6 text-indigo-400" /> Matérias
      </h1>
      <p className="mt-2 text-sm text-slate-400">Envie um PDF para identificar a matéria ou cadastre-a pelo nome.</p>

      <form onSubmit={addSubject} className="my-5 flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-sm text-slate-300">
          Nome da matéria
          <input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white" />
        </label>
        <button type="submit" disabled={!name.trim()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50">
          <Plus aria-hidden="true" className="h-4 w-4" /> Adicionar matéria
        </button>
      </form>

      <p role="status" className="mb-3 text-sm text-indigo-200">{notice}</p>
      {subjects.length ? (
        <ul className="mb-5 space-y-2">
          {subjects.map((subject) => (
            <li key={subject.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
              <button type="button" aria-pressed={subject.id === subjectId} onClick={() => setSubjectId(subject.id)}
                className="min-w-0 flex-1 break-words text-left font-medium text-slate-100 hover:text-indigo-300 aria-pressed:text-indigo-300">
                {subject.name}
                <span className="mt-1 block text-xs text-slate-400">{subject.materials.length} {subject.materials.length === 1 ? 'PDF analisado' : 'PDFs analisados'}</span>
              </button>
              <button type="button" aria-label={`Remover ${subject.name}`} onClick={() => setRemoving(subject.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-rose-300 hover:bg-rose-950">
                <Trash2 aria-hidden="true" className="h-4 w-4" /> Remover
              </button>
              {pendingRemoval?.id === subject.id && (
                <div className="w-full rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-sm text-rose-100">
                  <p>Remover {subject.name}, seus materiais e os eventos vinculados da agenda do aplicativo?</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => {
                      onRemove(subject);
                      if (subject.id === subjectId) setSubjectId('');
                      setRemoving(null);
                      setNotice(`Matéria removida: ${subject.name}.`);
                    }} className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white hover:bg-rose-600">Confirmar remoção</button>
                    <button type="button" onClick={() => setRemoving(null)} className="rounded-lg bg-slate-800 px-3 py-1.5 text-white hover:bg-slate-700">Cancelar</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="mb-5 text-sm text-slate-400">Nenhuma matéria cadastrada.</p>}

      {selected && <button type="button" onClick={() => { setSubjectId(''); setNotice(''); }}
        className="mb-3 text-sm text-indigo-300 underline">Identificar outra matéria pelo PDF</button>}
      <MaterialImport key={selected?.id ?? 'none'} subject={selected} onSave={saveAnalysis}
        onImport={onImport} onQuiz={onQuiz} onPlan={onPlan} />
    </div>
  );
}
