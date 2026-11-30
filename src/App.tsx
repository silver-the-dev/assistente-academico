import React, { useState, useEffect } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { ChatTutor } from './components/ChatTutor';
import { StudyPlanner } from './components/StudyPlanner';
import { SimuladoEngine } from './components/SimuladoEngine';
import { FlashcardsView } from './components/FlashcardsView';
import { GoogleCalendarSync } from './components/GoogleCalendarSync';
import { KnowledgeBase } from './components/KnowledgeBase';
import { PromptEngineeringLab } from './components/PromptEngineeringLab';
import { ProjectReport } from './components/ProjectReport';
import { INITIAL_EXAMS } from './data/fsgData';
import { isAcademicDate, isAcademicTime } from './utils/academicDates';
import { ExamEvent } from './types/academic';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [exams, setExams] = useState<ExamEvent[]>(() => {
    try {
      const saved = localStorage.getItem('fsg_ads_exams');
      if (saved) {
        const stored = JSON.parse(saved);
        if (Array.isArray(stored)) return stored.filter((event) => event &&
          !INITIAL_EXAMS.some((sample) => sample.id === event.id) &&
          isAcademicDate(event.date) && (event.time === '' || isAcademicTime(event.time)));
      }
    } catch (e) {
      // fallback
    }
    return [];
  });

  // Selected parameters for cross-tab transitions
  const [plannerSubject, setPlannerSubject] = useState('Modelagem e Banco de Dados Relacional');
  const [plannerDate, setPlannerDate] = useState('');
  const [quizSubject, setQuizSubject] = useState('Modelagem e Banco de Dados Relacional');

  const [quizMaterial, setQuizMaterial] = useState('');
  const [chatPrompt, setChatPrompt] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('fsg_ads_exams', JSON.stringify(exams));
    } catch (e) {
      // fallback
    }
  }, [exams]);

  const handleAddExams = (events: ExamEvent[]) => {
    const eventKey = (event: ExamEvent) => JSON.stringify([
      event.title.trim().toLocaleLowerCase('pt-BR'), event.subjectName.trim().toLocaleLowerCase('pt-BR'),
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

  const handleOpenPlanner = (subject: string, date: string) => {
    setPlannerSubject(subject);
    setPlannerDate(date);
    setActiveTab('planner');
  };

  const handleOpenQuiz = (subject: string, materialContext = '') => {
    setQuizSubject(subject);
    setQuizMaterial(materialContext);
    setActiveTab('quiz');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-600/30 selection:text-indigo-200">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        examCount={exams.length}
      />

      <main className="flex-1">
        {activeTab === 'chat' && (
          <ChatTutor
            initialPrompt={chatPrompt}
            clearInitialPrompt={() => setChatPrompt('')}
            exams={exams}
            onNavigateToCalendar={() => setActiveTab('calendar')}
          />
        )}

        {activeTab === 'planner' && (
          <StudyPlanner
            initialSubject={plannerSubject}
            initialDate={plannerDate}
            onAddExams={handleAddExams}
            exams={exams}
            onNavigateToCalendar={() => setActiveTab('calendar')}
            onNavigateToQuiz={handleOpenQuiz}
          />
        )}

        {activeTab === 'quiz' && (
          <SimuladoEngine
            initialSubject={quizSubject}
            materialContext={quizMaterial}
            onClearMaterial={() => setQuizMaterial('')}
            onNavigateToPlanner={(subject) => handleOpenPlanner(subject, '')}
          />
        )}

        {activeTab === 'flashcards' && <FlashcardsView />}

        <div hidden={activeTab !== 'calendar'}>
          <GoogleCalendarSync
            exams={exams}
            onAddExams={handleAddExams}
            onQuizFromMaterial={handleOpenQuiz}
            onNavigateToPlannerWithExam={handleOpenPlanner}
          />
        </div>

        {activeTab === 'subjects' && (
          <KnowledgeBase
            onSelectSubjectForChat={(prompt) => {
              setChatPrompt(prompt);
              setActiveTab('chat');
            }}
            onSelectSubjectForPlanner={(subject) => handleOpenPlanner(subject, '')}
            onSelectSubjectForQuiz={handleOpenQuiz}
          />
        )}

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
