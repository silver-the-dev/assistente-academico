export interface TeamMember {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  subjectsCount: number;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  semester: number;
  responsible: string;
  workload: string;
  description: string;
  topics: string[];
  keyTerms: string[];
  sampleQuestions: string[];
}

export const ACADEMIC_EVENT_TYPES = [
  'Prova A1', 'Prova A2', 'Trabalho Prático', 'Projeto Integrador', 'Substitutiva',
  'Prova', 'Aula', 'Atividade', 'Sessão de estudo',
] as const;

export type AcademicEventType = typeof ACADEMIC_EVENT_TYPES[number];

export interface ExamEvent {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  type: AcademicEventType;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm, or empty for an all-day event
  endTime?: string; // HH:mm on the same day
  location: string;
  weight: string;
  description: string;
  completed?: boolean;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  category: string;
  front: string;
  back: string;
  hint?: string;
}

export interface QuizOption {
  key: string;
  text: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  codeSnippet?: string;
  options: QuizOption[];
  correctAnswer: string;
  explanation: string;
}

export interface Quiz {
  title: string;
  subject: string;
  questions: QuizQuestion[];
}

export interface PromptVersion {
  id: string;
  category: 'Estudo' | 'Simulado' | 'Cronograma' | 'Datas e Provas';
  title: string;
  versions: {
    version: 'v1' | 'v2' | 'v3';
    date: string;
    promptText: string;
    targetOutput: string;
    improvements: string[];
    status: 'Básico' | 'Melhorado' | 'Otimizado para Produção';
  }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedActions?: { label: string; action: () => void }[];
}

export interface MaterialEvent {
  title: string;
  type: AcademicEventType;
  date: string;
  time: string;
  endTime: string;
  location: string;
  description: string;
  evidence: string;
}

export interface MaterialAnalysis {
  passages?: Array<{ page: number; text: string }>;
  subject: string;
  summary: string;
  topics: string[];
  events: MaterialEvent[];
}

export const MAX_PDF_BYTES = 25 * 1024 * 1024;
