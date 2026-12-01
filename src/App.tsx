import { useState, useEffect } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { ChatTutor } from './components/ChatTutor';
import { StudyPlanner } from './components/StudyPlanner';
import { SimuladoEngine } from './components/SimuladoEngine';
import { FlashcardsView } from './components/FlashcardsView';
import { GoogleCalendarSync } from './components/GoogleCalendarSync';
import { SubjectLibrary } from './components/SubjectLibrary';
import { readSubjects, subjectKey, type RegisteredSubject, type StudyMaterial } from './utils/subjectLibrary';
import { PromptEngineeringLab } from './components/PromptEngineeringLab';
import { ProjectReport } from './components/ProjectReport';
import { INITIAL_EXAMS } from './data/fsgData';
import { isAcademicDate, isAcademicTime } from './utils/academicDates';
import { ExamEvent } from './types/academic';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('subjects');
  const [exams, setExams] = useState<ExamEvent[]>(() => {
    try {
      const saved = localStorage.getItem('fsg_ads_exams');
      if (saved) {
        const stored = JSON.parse(saved);
        if (Array.isArray(stored)) return stored.filter((event) => event &&
          !INITIAL_EXAMS.some((sample) => sample.id === event.id) &&
          typeof event.subjectName === 'string' && typeof event.title === 'string' &&
          isAcademicDate(event.date) && (event.time === '' || isAcademicTime(event.time)));
      }
    } catch (e) {
      // fallback
    }
    return [];
  });

  const [subjects, setSubjects] = useState(() => readSubjects(exams));
  const [storageWarning, setStorageWarning] = useState(false);
  const [plannerSelection, setPlannerSelection] = useState({ subjectId: '', materialId: '', date: '' });
  const [quizSelection, setQuizSelection] = useState({ subjectId: '', materialId: '' });

  useEffect(() => {
    try {
      localStorage.setItem('fsg_ads_exams', JSON.stringify(exams));
      localStorage.setItem('academic_subjects', JSON.stringify(subjects));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, [exams, subjects]);

  function createSubject(rawName: string) {
    const name = rawName.trim().replace(/\s+/g, ' ');
    const existing = subjects.find((subject) => subjectKey(subject.name) === subjectKey(name));
    if (existing) return existing;
    const subject = { id: crypto.randomUUID(), name, materials: [] };
    setSubjects((current) => [...current, subject]);
    return subject;
  }

  function removeSubject(subject: RegisteredSubject) {
    setSubjects((current) => current.filter((item) => item.id !== subject.id));
    setExams((current) => current.filter((event) =>
      event.subjectId !== subject.id && subjectKey(event.subjectName) !== subjectKey(subject.name)));
    setPlannerSelection((current) => current.subjectId === subject.id ? { subjectId: '', materialId: '', date: '' } : current);
    setQuizSelection((current) => current.subjectId === subject.id ? { subjectId: '', materialId: '' } : current);
  }

  function saveMaterial(subjectId: string, material: StudyMaterial) {
    setSubjects((current) => current.map((subject) => subject.id === subjectId
      ? { ...subject, materials: [...subject.materials, material] } : subject));
  }

  const handleAddExams = (events: ExamEvent[]) => {
    const eventKey = (event: ExamEvent) => JSON.stringify([
      event.title.trim().toLocaleLowerCase('pt-BR'), subjectKey(event.subjectName),
      event.date, event.time,
    ]);
    const existing = new Set(exams.map(eventKey));
    const added = events.filter((event) => {
      const key = eventKey(event);
      if (existing.has(key)) return false;
      existing.add(key);
      return true;
    });
    setExams([...exams, ...added].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)));
    return added.length;
  };

  function openSubjects() {
    setActiveTab('subjects');
  }

  function openPlanner(subjectId: string, materialId: string, date = '') {
    setPlannerSelection({ subjectId, materialId, date });
    setActiveTab('planner');
  }

  function openQuiz(subjectId: string, materialId: string) {
    setQuizSelection({ subjectId, materialId });
    setActiveTab('quiz');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-600/30 selection:text-indigo-200">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        examCount={exams.length}
      />

      <main className="flex-1">
        {storageWarning && <p role="alert" className="mx-auto max-w-6xl px-4 pt-4 text-sm text-amber-300">O navegador não conseguiu salvar as alterações. Os dados desta sessão podem se perder ao recarregar.</p>}
        {activeTab === 'chat' && (
          <ChatTutor
            subjects={subjects}
            exams={exams}
            onOpenSubjects={openSubjects}
          />
        )}

        {activeTab === 'planner' && (
          <StudyPlanner
            subjects={subjects}
            initialSelection={plannerSelection}
            onOpenSubjects={openSubjects}
            onAddExams={handleAddExams}
            exams={exams}
            onNavigateToCalendar={() => setActiveTab('calendar')}
            onNavigateToQuiz={openQuiz}
          />
        )}

        {activeTab === 'quiz' && (
          <SimuladoEngine
            subjects={subjects}
            initialSelection={quizSelection}
            onOpenSubjects={openSubjects}
            onNavigateToPlanner={openPlanner}
          />
        )}

        {activeTab === 'flashcards' && <FlashcardsView subjects={subjects} onOpenSubjects={openSubjects} />}

        {activeTab === 'calendar' && (
          <GoogleCalendarSync
            subjects={subjects}
            exams={exams}
            onAddExams={handleAddExams}
            onOpenSubjects={openSubjects}
            onNavigateToPlannerWithExam={(name, date) => {
              const subject = subjects.find((item) => subjectKey(item.name) === subjectKey(name));
              openPlanner(subject?.id ?? '', subject?.materials.at(-1)?.id ?? '', date);
            }}
          />
        )}

        <div hidden={activeTab !== 'subjects'}>
          <SubjectLibrary subjects={subjects} onCreate={createSubject}
            onRemove={removeSubject} onSaveMaterial={saveMaterial} onImport={handleAddExams}
            onQuiz={openQuiz} onPlan={openPlanner} />
        </div>

        {activeTab === 'prompts' && <PromptEngineeringLab />}

        {activeTab === 'report' && <ProjectReport />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            <strong className="text-slate-400">Agente Acadêmico ADS · FSG</strong> — Projeto desenvolvido no Google AI Studio
          </p>
          <p className="text-slate-400">
            Davi Chidem · Guilherme Matte · João
          </p>
        </div>
      </footer>
    </div>
  );
}
