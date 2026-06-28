// ----------------------------------------------------------------------------
// Shared domain types for the LMS frontend.
// Mirrors the Drizzle schema in lms_api/src/db/schema/*.
// ----------------------------------------------------------------------------

export type UserRole = 'admin' | 'support' | 'learner';
export type CourseType = 'recorded' | 'ongoing';
export type AssignmentType = 'mcq' | 'text' | 'code';
export type SubmissionStatus = 'pending' | 'passed' | 'failed';

// `Role` kept as an alias for legacy imports.
export type Role = UserRole;

// ---- Users -----------------------------------------------------------------

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---- Courses / Modules / Lessons -------------------------------------------

export interface Course {
  id: string;
  title: string;
  description?: string | null;
  type: CourseType;
  thumbnailUrl?: string | null;
  isPublished: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt?: string;
  moduleCount?: number;
  lessonCount?: number;
  enrollmentCount?: number;
  modules?: CourseModule[]; // recorded courses
  lessons?: Lesson[]; // ongoing courses (flat)
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  orderIndex: number;
  createdAt?: string;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  moduleId?: string | null;
  courseId?: string | null;
  title: string;
  vimeoUrl: string;
  orderIndex: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
  isCompleted?: boolean;
  isLocked?: boolean;
  watchProgressPercent?: number;
  isVideoWatched?: boolean;
  assignments?: Assignment[];
}

// ---- Assignments -----------------------------------------------------------

export interface McqQuestion {
  id: string;
  assignmentId?: string;
  questionText: string;
  options: string[];
  /** Omitted in API responses sent to learners. */
  correctIndex?: number;
  orderIndex: number;
}

export interface Assignment {
  id: string;
  lessonId: string;
  title: string;
  description?: string | null;
  type: AssignmentType;
  orderIndex: number;
  questions?: McqQuestion[];
  submission?: LearnerSubmission | null;
}

// ---- Submissions -----------------------------------------------------------

export type McqSubmissionData = {
  answers: number[];
  results?: boolean[];
  feedback?: string;
};
export type TextSubmissionData = { answer: string; feedback?: string };
export type CodeSubmissionData = {
  language: string;
  code: string;
  feedback?: string;
};
export type SubmissionData =
  | McqSubmissionData
  | TextSubmissionData
  | CodeSubmissionData;

export interface LearnerSubmission {
  id: string;
  status: SubmissionStatus;
  score?: number | null;
  submissionData: Record<string, unknown>;
  submittedAt: string;
}

export interface AdminSubmission extends LearnerSubmission {
  assignmentId: string;
  learnerId: string;
  learnerName: string;
  learnerEmail: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
}

// ---- Enrollments / Progress -----------------------------------------------

export interface Enrollment {
  id: string;
  learnerId: string;
  courseId: string;
  enrolledAt: string;
  completedAt?: string | null;
  learnerName?: string;
  learnerEmail?: string;
  courseName?: string;
  courseTitle?: string;
  enrolledBy?: string | null;
  enrolledByName?: string | null;
}

export interface LearnerEnrollment {
  id: string;
  courseId: string;
  course: Pick<
    Course,
    'id' | 'title' | 'description' | 'type' | 'thumbnailUrl' | 'isPublished'
  >;
  enrolledAt: string;
  completedAt: string | null;
  progress: {
    totalLessons: number;
    completedLessons: number;
    percentComplete: number;
  };
}

export interface CourseProgress {
  totalLessons: number;
  completedLessons: number;
  percentComplete: number;
  modules: CourseModule[]; // populated for recorded, empty for ongoing
  lessons: Lesson[]; // populated for ongoing (flat), empty for recorded
}

export interface LearnerDashboardStats {
  courses: {
    enrolled: number;
    completed: number;
    lessonsCompleted: number;
    totalLessons: number;
    percentComplete: number;
  };
  videos: {
    watched: number;
    total: number;
    watchTimeSeconds: number;
  };
  assessments: {
    assigned: number;
    submitted: number;
    passed: number;
    inProgress: number;
  };
}

// ---- API envelopes ---------------------------------------------------------

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedData<T> {
  items?: T[];
  users?: T[];
  courses?: T[];
  enrollments?: T[];
  total: number;
  page: number;
  limit: number;
}

// ---- Auth payloads ---------------------------------------------------------

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

// ---- Assessments -----------------------------------------------------------

export interface AssessmentOption {
  id: string;
  text: string;
  orderIndex: number;
  isCorrect?: boolean;
}

export interface AssessmentQuestion {
  id?: string;
  text: string;
  orderIndex?: number;
  options: AssessmentOption[];
}

export interface AssessmentListItem {
  id: string;
  title: string;
  description?: string | null;
  timeLimitMinutes: number;
  allowRetake: boolean;
  resultsReleased: boolean;
  isActive: boolean;
  createdAt: string;
  questionCount: number;
  assignedLearnerCount: number;
}

export interface AssignedLearner {
  id: string;
  name: string;
  email: string;
  assignedAt: string;
  reattemptsAllowed: number;
  attemptCount: number;
  latestAttemptNumber: number | null;
  latestScore: number | null;
  latestTotalQuestions: number | null;
  latestSubmittedAt: string | null;
  activeAttemptNumber: number | null;
  activeStartedAt: string | null;
}

export interface StaffAssessmentDetail extends AssessmentListItem {
  questions: AssessmentQuestion[];
  assignedLearners: AssignedLearner[];
  submissionCount: number;
  updatedAt?: string;
}

export interface AssessmentResultRow {
  submissionId: string;
  learnerId: string;
  learnerName: string;
  learnerEmail: string;
  attemptNumber: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  timedOut: boolean;
  submittedAt: string;
  timeTakenSeconds: number | null;
}

export interface LearnerAssessmentListItem {
  id: string;
  title: string;
  description: string | null;
  timeLimitMinutes: number;
  allowRetake: boolean;
  resultsReleased: boolean;
  reattemptsAllowed: number;
  totalQuestions: number;
  attemptCount: number;
  score: number | null;
  submittedTotalQuestions: number | null;
  latestAttemptNumber: number | null;
  submittedAt: string | null;
  remainingSeconds: number | null;
  activeAttemptNumber: number | null;
  status: 'pending' | 'completed';
}

export interface LearnerTakeAssessment {
  id: string;
  title: string;
  description: string | null;
  timeLimitMinutes: number;
  allowRetake: boolean;
  resultsReleased: boolean;
  reattemptsAllowed: number;
  activeAttemptNumber: number | null;
  latestAttemptNumber: number | null;
  score: number | null;
  totalQuestions: number | null;
  submittedAt: string | null;
  startedAt: string | null;
  endsAt: string | null;
  remainingSeconds: number | null;
  status: 'pending' | 'completed';
  questions: AssessmentQuestion[];
}

export interface AssessmentSubmissionAnswer {
  questionId: string;
  questionText: string;
  orderIndex: number;
  optionId: string;
  optionText: string;
  isCorrect: boolean;
  selectedOptionId?: string;
}

export interface AssessmentSubmissionDetail {
  id: string;
  learnerId?: string;
  learnerName?: string;
  learnerEmail?: string;
  attemptNumber: number;
  score: number;
  totalQuestions: number;
  timedOut: boolean;
  submittedAt: string;
  percentage: number;
  answers: AssessmentSubmissionAnswer[];
  title?: string;
}

export interface AssessmentQuestionInput {
  text: string;
  options: string[];
  correctOptionIndex: number;
}

export interface AssessmentFormPayload {
  title: string;
  description?: string;
  timeLimitMinutes: number;
  allowRetake: boolean;
  questions: AssessmentQuestionInput[];
  learnerIds: string[];
}

