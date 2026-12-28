export type Track = "ts" | "dotnet";
export type Level = "junior" | "mid";
export type MemberRole = "member" | "reviewer" | "admin" | "founder";

export type FindingCategory =
  | "bug"
  | "correctness"
  | "reliability"
  | "performance"
  | "security"
  | "maintainability"
  | "other";

export type MistakeCategory =
  | "security"
  | "data"
  | "design"
  | "testing"
  | "debugging"
  | "performance"
  | "tooling"
  | "communication";

export interface ApiProblem {
  type?: string;
  title?: string;
  status?: number;
  code?: string;
  detail?: string;
  traceId?: string;
}

export interface RequestLinkResult {
  accepted: boolean;
  retryAfterSeconds: number | null;
}

export interface AuthSessionDto {
  sessionId: string;
  memberId: string;
  expiresAt: string;
}

export interface ConsentDto {
  purpose: "contentReuse" | "claudeScoring" | string;
  policyVersion: string;
  granted: boolean;
}

export interface MemberProfileDto {
  role: MemberRole | string;
  track: Track | null;
  level: Level | null;
  goal: string | null;
  consents: ConsentDto[];
  status: "onboarding" | "active" | string;
  aiScoringEnabled: boolean;
}

export interface ContentFileDto {
  path: string;
  language: string;
  diff: string;
}

export interface ContentProjectionDto {
  stableId: string;
  version: number;
  type: string;
  track: Track | string;
  level: Level | string;
  moduleSlug: string;
  title: string;
  brief: string;
  files: ContentFileDto[];
  estimatedMinutes: number[];
  status: string;
}

export interface FindingInput {
  file: string;
  fromLine: number;
  toLine: number;
  category: FindingCategory | string;
  explanation: string;
}

export interface FindingDto extends FindingInput {
  findingId: string;
}

export interface AttemptDto {
  id: string;
  contentStableId: string;
  contentVersion: number;
  kind: string;
  status: "draft" | "submitted" | "scoring_pending" | "review_pending" | "scored" | string;
  startedAt: string;
  submittedAt: string | null;
  attemptOrdinal: number;
  findings: FindingDto[];
  revision: number;
}

export interface DraftSummaryDto {
  id: string;
  contentStableId: string;
  contentVersion: number;
  kind: string;
  status: string;
  startedAt: string;
}

export interface DraftPageDto {
  items: DraftSummaryDto[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ResultDto {
  status: string;
  caught: number;
  missed: number;
  falseAlarms: number;
  humanReviewPending: boolean;
  qualitativeScores: number[] | null;
  explanationScores: number[] | null;
  feedback?: string | null;
}

export interface ReflectionReceiptDto {
  attemptId: string;
  savedAt: string;
}

export interface PlacementWorkspaceDto {
  placementId: string;
  formId: string;
  track: Track | string;
  level: Level | string;
  status: "assigned" | "pending_design_review" | string;
  assignedAt: string;
  brief: string;
  file: ContentFileDto;
  findings: FindingInput[];
  designResponse: string;
}

export interface PlacementResultDto {
  placementId: string;
  status: string;
  caught: number;
  total: number;
  designScore: number | null;
  recommendation: string | null;
  feedback?: string | null;
}

export interface CatalogModuleDto {
  slug: string;
  title: string;
  status: string;
  synthetic?: boolean;
  version?: number;
}

export interface CatalogPillarDto {
  id: string;
  slug: string;
  title: string;
  topics: string[];
  modules: CatalogModuleDto[];
}

export interface CatalogResponseDto {
  items: CatalogPillarDto[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface LessonStepDto {
  title: string;
  prompt: string;
  explanation: string;
  diagramText: string;
}

export interface ModuleDetailDto {
  slug?: string;
  moduleSlug?: string;
  title: string;
  synthetic?: boolean;
  status?: string;
  estimatedMinutes: number[] | number;
  prerequisites: string[];
  objectives: string[];
  steps: LessonStepDto[];
  exampleComment: string;
  reflection: string;
  practice: string;
  schemaVersion?: number;
  version?: number;
  lessons?: CleanCodeLessonDto[];
  finalChallenge?: CleanCodeFinalChallengeDto;
}

export interface CleanCodeLessonBlockDto {
  kind: "explanation" | "worked-example" | "diagram" | string;
  text: string;
  diagramText?: string | null;
}

export interface CleanCodeExampleDto {
  scenario: string;
  typescript: string;
  csharp: string;
}

export interface CleanCodeCheckDto {
  question: string;
  feedback: string;
}

export interface CleanCodeExerciseReferenceDto {
  stableId: string;
  version: number;
  type: "dailyDiff" | string;
  track?: Track | string;
  level?: Level | string;
}

export interface CleanCodeLessonDto {
  lessonId: string;
  order: number;
  title: string;
  objective: string;
  blocks: CleanCodeLessonBlockDto[];
  example: CleanCodeExampleDto;
  tradeoff: string;
  check: CleanCodeCheckDto;
  exerciseReference?: Record<"typescript" | "csharp", Record<"junior" | "mid", string>> | CleanCodeExerciseReferenceDto | string | null;
}

export interface CleanCodeFinalVariantDto {
  stableId: string;
  version: number;
  type: string;
  brief: string;
}

export interface CleanCodeFinalTrackDto {
  file: string;
  language: string;
  juniorVariant: CleanCodeFinalVariantDto;
  midVariant: CleanCodeFinalVariantDto;
}

export interface CleanCodeFinalChallengeDto {
  estimatedMinutes: number[];
  brief: string;
  tracks: { typescript: CleanCodeFinalTrackDto; csharp: CleanCodeFinalTrackDto };
  assessment: {
    junior: string;
    mid: string;
    correctness: string;
    preference: string;
    feedback: string;
  };
  sampleDiffs: { typescript: string; csharp: string };
}

export interface ModuleProgressDto {
  moduleSlug: string;
  version: number;
  completedLessonIds: string[];
}

export interface ExerciseSummaryDto {
  stableId: string;
  version: number;
  type: string;
  track: Track | string;
  level: Level | string;
  moduleSlug: string;
  title: string;
  estimatedMinutes: number[];
  status: string;
  synthetic?: boolean;
}

export interface ExerciseListDto {
  items: ExerciseSummaryDto[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PracticePointDto {
  attemptId: string;
  contentStableId: string;
  contentVersion: number;
  attemptOrdinal: number;
  submittedAt: string;
  caught: number;
  total: number;
  falseAlarms: number;
  humanReviewPending: boolean;
  reflected: boolean;
  explanationScore?: number | null;
}

export interface PlacementPointDto {
  placementId: string;
  track: string;
  stage: string;
  status: string;
  caught: number | null;
  total: number;
  designScore: number | null;
}

export interface CategoryCountDto {
  category: string;
  count: number;
  lastReflectedAt: string;
}

export interface PracticeDayDto {
  date: string;
  sampleSize: number;
  caught: number;
  total: number;
  catchRate: number | null;
  changeFromPreviousDay: number | null;
}

export interface ProgressDto {
  sampleSize: number;
  reflectionCount: number;
  caught: number;
  total: number;
  catchRate: number | null;
  attempts: PracticePointDto[];
  placements: PlacementPointDto[];
  nextAction:
    | "resume_placement"
    | "resume_draft"
    | "reflect"
    | "start_placement"
    | "start_lesson"
    | "practice"
    | string;
  dailyPractice?: PracticeDayDto[];
  categoryBreakdown?: CategoryCountDto[];
  recommendedFocus?: string | null;
}

export interface MistakeDto {
  attemptId: string;
  category: MistakeCategory | string;
  nextAction: string;
  savedAt: string;
}

export interface MistakeListDto {
  items: MistakeDto[];
  categoryBreakdown?: CategoryCountDto[];
  recommendedFocus?: string | null;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface AdminReviewFinding {
  findingId?: string;
  file: string;
  fromLine: number;
  toLine: number;
  category: string;
  explanation: string;
}

export interface AdminReviewItemDto {
  id: string;
  kind: "dailyDiff" | "placement" | string;
  title: string;
  findings: AdminReviewFinding[];
  designResponse?: string | null;
  status: string;
  score?: number | null;
  feedback?: string | null;
}

export interface AdminReviewsDto {
  items: AdminReviewItemDto[];
}

export interface AdminContentItemDto {
  stableId: string;
  version: number;
  title: string;
  status: string;
}

export interface AdminContentListDto {
  items: AdminContentItemDto[];
}
