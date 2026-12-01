import type { RegisteredSubject } from '../utils/subjectLibrary';

interface MaterialPickerProps {
  subjects: RegisteredSubject[];
  subjectId: string;
  materialId: string;
  onSubjectChange: (id: string) => void;
  onMaterialChange: (id: string) => void;
  onOpenSubjects: () => void;
  disabled?: boolean;
}

export function MaterialPicker({
  subjects, subjectId, materialId, onSubjectChange, onMaterialChange, onOpenSubjects, disabled,
}: MaterialPickerProps) {
  const subject = subjects.find((item) => item.id === subjectId);
  const field = 'mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60';
  return (
    <div className="space-y-3">
      <label className="block text-sm text-slate-300">
        Matéria
        <select className={field} disabled={disabled || !subjects.length} value={subjectId}
          onChange={(event) => onSubjectChange(event.target.value)}>
          <option value="">Selecione uma matéria</option>
          {subjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="block text-sm text-slate-300">
        Material de referência
        <select className={field} disabled={disabled || !subject?.materials.length} value={materialId}
          onChange={(event) => onMaterialChange(event.target.value)}>
          <option value="">Selecione um PDF analisado</option>
          {subject?.materials.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      {!subject?.materials.length && (
        <button type="button" onClick={onOpenSubjects} className="text-sm text-indigo-300 underline">
          Cadastrar matéria ou enviar PDF
        </button>
      )}
    </div>
  );
}
