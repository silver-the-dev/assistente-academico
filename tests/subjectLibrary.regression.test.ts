import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { materialContext, readSubjects, type StudyMaterial } from '../src/utils/subjectLibrary';
import type { ExamEvent } from '../src/types/academic';

function withCatalog(t: TestContext, stored: string | null) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key: string) => key === 'academic_subjects' ? stored : null },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
}

// Registros de teste para simular a agenda de versões anteriores.
function legacySession(id: string, subjectName: string): ExamEvent {
  return {
    id, subjectName, subjectId: 'material', title: 'Revisão', type: 'Sessão de estudo',
    date: '2026-12-01', time: '', location: '', weight: '', description: '',
  };
}

test('primeiro acesso começa sem matérias', (t) => {
  withCatalog(t, null);
  assert.deepEqual(readSubjects([]), []);
});

test('recupera matérias distintas da agenda antiga mesmo quando compartilham o id genérico', (t) => {
  withCatalog(t, null);
  const subjects = readSubjects([
    legacySession('1', 'Engenharia de Software'),
    legacySession('2', ' ENGENHARIA   DE SOFTWARE '),
    legacySession('3', 'Modelagem'),
  ]);
  assert.deepEqual(subjects.map((subject) => subject.name).sort(), ['Engenharia de Software', 'Modelagem']);
  assert.equal(new Set(subjects.map((subject) => subject.id)).size, 2);
  assert.ok(subjects.every((subject) => subject.materials.length === 0));
});

test('um catálogo salvo vazio continua vazio após recarregar', (t) => {
  withCatalog(t, '[]');
  assert.deepEqual(readSubjects([legacySession('1', 'Matéria removida')]), []);
});

test('preserva os tópicos de análises antigas e inclui página e trecho quando disponíveis', () => {
  const material: StudyMaterial = {
    id: 'aula-6', name: 'Aula 6 - ES.pdf',
    analysis: {
      subject: 'Engenharia de Software', topics: ['Diagramas de casos de uso'],
      summary: 'Atores e casos de uso.', events: [],
    },
  };
  assert.match(materialContext(material), /Diagramas de casos de uso/);
  const excerpt = 'Identificar e organizar requisitos funcionais do sistema.';
  material.analysis.passages = [{ page: 10, text: excerpt }];
  const context = materialContext(material);
  assert.ok(context.includes(material.name));
  assert.ok(context.includes(excerpt));
  assert.match(context, /página\s+10\b/i);
});
