import type { ExamEvent, MaterialAnalysis } from '../types/academic';

export interface StudyMaterial {
  id: string;
  name: string;
  analysis: MaterialAnalysis;
}

export interface RegisteredSubject {
  id: string;
  name: string;
  materials: StudyMaterial[];
}

export function subjectKey(name: string) {
  return name.trim().normalize('NFC').replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
}

export function readSubjects(exams: ExamEvent[]): RegisteredSubject[] {
  try {
    const saved = localStorage.getItem('academic_subjects');
    if (saved !== null) {
      const subjects: unknown = JSON.parse(saved);
      if (Array.isArray(subjects)) return subjects;
    }
  } catch {
    // Recover the disciplines from the existing agenda if the catalog is unavailable.
  }

  const recovered = new Map<string, RegisteredSubject>();
  for (const event of exams) {
    const name = event.subjectName?.trim();
    if (name && !recovered.has(subjectKey(name))) {
      recovered.set(subjectKey(name), { id: crypto.randomUUID(), name, materials: [] });
    }
  }
  return [...recovered.values()];
}

export function materialContext(material: StudyMaterial) {
  return [
    'Arquivo: ' + material.name,
    'Tópicos: ' + material.analysis.topics.join(', '),
    'Resumo: ' + material.analysis.summary,
    ...(material.analysis.passages ?? []).map(p => 'Página ' + p.page + ': ' + p.text),
  ].join('\n').slice(0, 24000);
}
