import assert from 'node:assert/strict';
import test from 'node:test';
import type { GoogleGenAI } from '@google/genai';
import { analyzeMaterial } from '../materialAnalysis';
import { generateIcsContent } from '../src/utils/calendarUtils';
import { readStudyPlan } from '../studyPlan';

const first = { date: '2027-03-01', topic: 'UML', activity: 'Desenhar um diagrama.', goal: 'Identificar os atores.' };
const second = { ...first, date: '2027-03-02', topic: 'Requisitos' };
const plan = (sessions: unknown[]) => JSON.stringify({ strategy: 'Praticar.', sessions, checklist: ['Rever os diagramas.'] });

test('a tabela e o calendário usam as mesmas sessões em ordem de data', () => {
  const result = readStudyPlan(plan([second, first]), first.date, second.date);
  assert.deepEqual(result.sessions, [first, second]);
  assert.match(result.plan, /01\/03\/2027 \| UML/);
  const ics = generateIcsContent(result.sessions.map((s, i) => ({
    title: s.topic, date: s.date, id: String(i), type: 'Sessão de estudo', time: '', location: '',
    subjectId: 'es', subjectName: 'Engenharia de Software', description: s.activity, weight: '',
  })));
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2);
  assert.match(ics, /DTSTART;VALUE=DATE:20270301/);
  assert.match(ics, /DTEND;VALUE=DATE:20270303/);
});

test('rejeita sessão fora do período, data impossível ou plano incompleto', () => {
  for (const value of [[], [{ ...first, date: '2027-02-29' }], [{ ...first, date: '2027-03-03' }], [{ ...first, goal: '' }]]) {
    assert.throws(() => readStudyPlan(plan(value), first.date, second.date));
  }
});

test('atividade com data incompleta fica disponível para revisão', async () => {
  const event = { title: 'Praticar UML', type: 'Atividade', evidence: 'Página 1: em 3 de março',
    location: '', description: '', date: '2027-03-03', time: '', endTime: '18:00' };
  const data = { subject: 'Engenharia de Software', topics: ['UML'], summary: 'Modelagem.', events: [event] };
  const ai = { models: { generateContent: async () => ({ text: JSON.stringify(data) }) } };
  const analysis = await analyzeMaterial(ai as unknown as GoogleGenAI, 'teste', Buffer.from('%PDF-'));
  assert.deepEqual(analysis.events, [{ ...event, date: '', endTime: '' }]);
});

test('libera o arquivo temporário mesmo em caso de falha do modelo', async () => {
  const deleted: string[] = [];
  const ai = {
    files: {
      upload: async () => ({ name: 'files/teste', uri: 'arquivo', state: 'ACTIVE' }),
      delete: async ({ name }: { name: string }) => { deleted.push(name); },
    },
    models: { generateContent: async () => { throw new Error('indisponível'); } },
  };
  await assert.rejects(analyzeMaterial(ai as unknown as GoogleGenAI, 'teste', Buffer.alloc(15 * 1024 * 1024)), /indisponível/);
  assert.deepEqual(deleted, ['files/teste']);
});
