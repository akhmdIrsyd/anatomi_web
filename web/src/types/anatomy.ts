export type UserRole = 'STUDENT' | 'LECTURER' | 'ADMIN' | 'GUEST';
export type StudyStatus = 'UNSEEN' | 'VIEWED' | 'MASTERED';
export type CameraPreset = 'anterior' | 'posterior' | 'lateral_r' | 'lateral_l' | 'superior' | 'inferior';
export type RenderMode = 'normal' | 'xray' | 'isolate';

export interface ClassroomInfo {
  id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  lecturerName?: string;
  memberCount?: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive?: boolean;
  identifierNumber: string;
  institution: string;
  cohort?: string | null;
  classroomId?: string | null;
  classroom?: ClassroomInfo | null;
}

export interface Landmark {
  id: string;
  structureId: string;
  nameId: string;
  nameLatin: string;
  description: string;
  position3d: [number, number, number];
}

export interface StudyProgressRecord {
  id: string;
  userId: string;
  structureId: string;
  status: StudyStatus;
  isBookmarked: boolean;
  personalNotes: string;
  updatedAt: string;
}

export interface AnatomicalStructure {
  id: string;
  regionId: string;
  slug: string;
  nameId: string;
  nameLatin: string;
  boneType: string;
  side: string;
  description: string;
  clinicalNotes: string;
  articulation: string;
  meshKey: string;
  modelUrl?: string | null;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  isFeaturedComplex: boolean;
  sortOrder: number;
  landmarks: Landmark[];
  userProgress?: StudyProgressRecord | null;
  region?: {
    id: string;
    slug: string;
    nameId: string;
    nameLatin: string;
    meshGroupKey: string;
  };
}

export interface Region {
  id: string;
  slug: string;
  nameId: string;
  nameLatin: string;
  category: string;
  description: string;
  totalEntriesDisplay: number;
  sortOrder: number;
  meshGroupKey: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  calloutPosition: [number, number, number];
  calloutSide: 'left' | 'right';
  structures: AnatomicalStructure[];
}

export interface AtlasSummary {
  regionCount: number;
  totalEntriesDisplay: number;
  interactiveStructureCount: number;
}

export interface PracticumQuizListItem {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  isPublished: boolean;
  region: { id: string; slug: string; nameId: string; nameLatin: string } | null;
  classroom?: { id: string; name: string; code: string } | null;
  createdBy: string;
  questionCount: number;
  totalAttempts: number;
  bestAttempt: {
    id: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    completedAt: string;
  } | null;
  createdAt: string;
}

export interface QuizQuestionClient {
  id: string;
  questionType: 'IDENTIFY_3D' | 'MCQ';
  promptText: string;
  options: string[] | null;
  sortOrder: number;
  hintCameraPosition: [number, number, number] | null;
  hintCameraTarget: [number, number, number] | null;
  highlightMeshKey: string | null;
}

export interface QuizDetailClient {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  region: { id: string; slug: string; nameId: string; nameLatin: string } | null;
  createdBy: string;
  questions: QuizQuestionClient[];
}

export interface QuizResultItem {
  questionId: string;
  questionType: 'IDENTIFY_3D' | 'MCQ';
  promptText: string;
  submittedAnswer: string;
  correctAnswer: string;
  targetStructureName: string | null;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizSubmissionResponse {
  attempt: {
    id: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    completedAt: string;
  };
  results: QuizResultItem[];
}
