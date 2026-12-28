import type {
  AdminContentListDto,
  AdminReviewsDto,
  ApiProblem,
  AttemptDto,
  CatalogResponseDto,
  ContentProjectionDto,
  DraftPageDto,
  ExerciseListDto,
  FindingInput,
  Level,
  MemberProfileDto,
  MistakeListDto,
  ModuleDetailDto,
  ModuleProgressDto,
  PlacementResultDto,
  PlacementWorkspaceDto,
  ProgressDto,
  ReflectionReceiptDto,
  ResultDto,
  Track,
} from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;

  constructor(status: number, code: string, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  const fallback = "We couldn't complete this request. Try again in a moment.";
  try {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("json")) {
      const payload = (await response.json()) as ApiProblem;
      const code = payload.code || (response.status === 401 ? "unauthenticated" : "request_failed");
      const safeDetails: Record<string, string> = {
        invalid_credentials: "Email or password is incorrect.",
        account_unavailable: "An account could not be created with this email. Try signing in or use another email.",
        invalid_request: "Check the information and try again.",
        rate_limited: "Too many attempts. Wait a little and try again.",
        unauthenticated: "Please sign in to continue.",
        upstream_unavailable: "Buildwise is temporarily unavailable. Try again in a moment.",
        not_found: "That item is not available.",
        revision_conflict: "This draft changed in another tab. Reload the latest draft and try again.",
        attempt_conflict: "This draft changed in another tab. Reload the latest draft and try again.",
        content_unavailable: "This exercise version is temporarily unavailable.",
        result_unavailable: "Your result is not ready yet.",
        cross_site_request: "This request was blocked for your security. Reload the page and try again.",
      };
      const detail = safeDetails[code] || (response.status === 409
        ? "This item changed. Reload it and try again."
        : response.status === 422
          ? "Review the information and try again."
          : response.status === 404
            ? "That item is not available."
            : fallback);
      return new ApiError(response.status, code, detail);
    }
    return new ApiError(response.status, "request_failed", fallback);
  } catch {
    return new ApiError(response.status, "request_failed", fallback);
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "upstream_unavailable", "Buildwise is temporarily unavailable. Try again in a moment.");
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text.trim()) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

function isMemberProfile(value: unknown): value is MemberProfileDto {
  return Boolean(
    value &&
      typeof value === "object" &&
      "role" in value &&
      typeof (value as { role?: unknown }).role === "string",
  );
}

export const api = {
  async signUp(input: { email: string; password: string }): Promise<MemberProfileDto> {
    const profile = await apiFetch<MemberProfileDto | undefined>("/api/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return isMemberProfile(profile) ? profile : api.me();
  },

  async login(input: { email: string; password: string }): Promise<MemberProfileDto> {
    const profile = await apiFetch<MemberProfileDto | undefined>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return isMemberProfile(profile) ? profile : api.me();
  },

  logout(): Promise<void> {
    return apiFetch<void>("/api/v1/auth/logout", {
      method: "POST",
    });
  },

  me(): Promise<MemberProfileDto> {
    return apiFetch<MemberProfileDto>("/api/v1/me");
  },

  updatePreferences(input: { track?: Track; level?: Level; goal?: string }): Promise<MemberProfileDto> {
    return apiFetch<MemberProfileDto>("/api/v1/me/preferences", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  recordConsent(input: {
    purpose: "contentReuse" | "claudeScoring";
    policyVersion: "v1";
    granted: boolean;
  }): Promise<MemberProfileDto> {
    return apiFetch<MemberProfileDto>("/api/v1/me/consents", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  catalog(): Promise<CatalogResponseDto> {
    return apiFetch<CatalogResponseDto>("/api/v1/catalog");
  },

  moduleDetail(slug: string): Promise<ModuleDetailDto> {
    return apiFetch<ModuleDetailDto>(`/api/v1/modules/${encodeURIComponent(slug)}`);
  },

  moduleProgress(slug: string, version: number): Promise<ModuleProgressDto> {
    return apiFetch<ModuleProgressDto>(
      `/api/v1/modules/${encodeURIComponent(slug)}/progress?version=${version}`,
    );
  },

  completeModuleLesson(slug: string, lessonId: string, version: number, completed: boolean): Promise<ModuleProgressDto> {
    return apiFetch<ModuleProgressDto>(
      `/api/v1/modules/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}/completion`,
      { method: "PUT", body: JSON.stringify({ version, completed }) },
    );
  },

  exercises(filters?: { track?: Track; level?: Level; type?: "dailyDiff" }): Promise<ExerciseListDto> {
    const params = new URLSearchParams();
    if (filters?.type) params.set("type", filters.type);
    if (filters?.track) params.set("track", filters.track);
    if (filters?.level) params.set("level", filters.level);
    const qs = params.toString();
    return apiFetch<ExerciseListDto>(`/api/v1/exercises${qs ? `?${qs}` : ""}`);
  },

  startPlacement(track: Track, level: Level): Promise<PlacementWorkspaceDto> {
    return apiFetch<PlacementWorkspaceDto>("/api/v1/placements/start", {
      method: "POST",
      body: JSON.stringify({ track, level }),
    });
  },

  getPlacement(id: string): Promise<PlacementWorkspaceDto> {
    return apiFetch<PlacementWorkspaceDto>(`/api/v1/placements/${encodeURIComponent(id)}`);
  },

  savePlacementDraft(id: string, findings: FindingInput[], designResponse: string): Promise<PlacementWorkspaceDto> {
    return apiFetch<PlacementWorkspaceDto>(`/api/v1/placements/${encodeURIComponent(id)}/draft`, {
      method: "PUT",
      body: JSON.stringify({ findings, designResponse }),
    });
  },

  submitPlacement(id: string): Promise<PlacementResultDto> {
    return apiFetch<PlacementResultDto>(`/api/v1/placements/${encodeURIComponent(id)}/submit`, {
      method: "POST",
    });
  },

  getPlacementResult(id: string): Promise<PlacementResultDto> {
    return apiFetch<PlacementResultDto>(`/api/v1/placements/${encodeURIComponent(id)}/result`);
  },

  createAttempt(contentStableId: string, contentVersion = 1, kind = "dailyDiff",
    variant?: { track: Track; level: Level }): Promise<AttemptDto> {
    return apiFetch<AttemptDto>("/api/v1/attempts", {
      method: "POST",
      body: JSON.stringify({ contentStableId, contentVersion, kind, ...variant }),
    });
  },

  listDrafts(cursor?: string | null): Promise<DraftPageDto> {
    const params = new URLSearchParams({ status: "draft" });
    if (cursor) params.set("cursor", cursor);
    return apiFetch<DraftPageDto>(`/api/v1/me/attempts?${params.toString()}`);
  },

  getAttempt(id: string): Promise<AttemptDto> {
    return apiFetch<AttemptDto>(`/api/v1/attempts/${encodeURIComponent(id)}`);
  },

  getAttemptContent(id: string): Promise<ContentProjectionDto> {
    return apiFetch<ContentProjectionDto>(`/api/v1/attempts/${encodeURIComponent(id)}/content`);
  },

  saveAttemptDraft(id: string, findings: FindingInput[], revision: number): Promise<AttemptDto> {
    return apiFetch<AttemptDto>(`/api/v1/attempts/${encodeURIComponent(id)}/draft`, {
      method: "PUT",
      body: JSON.stringify({ findings, revision, replace: true }),
    });
  },

  submitAttempt(id: string, idempotencyKey: string, revision: number): Promise<AttemptDto> {
    return apiFetch<AttemptDto>(`/api/v1/attempts/${encodeURIComponent(id)}/submit`, {
      method: "POST",
      body: JSON.stringify({ idempotencyKey, revision }),
    });
  },

  getAttemptResult(id: string): Promise<ResultDto> {
    return apiFetch<ResultDto>(`/api/v1/attempts/${encodeURIComponent(id)}/result`);
  },

  saveReflection(input: {
    attemptId: string;
    missedCategory: string;
    why: string;
    nextAction: string;
  }): Promise<ReflectionReceiptDto> {
    return apiFetch<ReflectionReceiptDto>("/api/v1/reflections", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  progress(): Promise<ProgressDto> {
    return apiFetch<ProgressDto>("/api/v1/progress");
  },

  mistakes(): Promise<MistakeListDto> {
    return apiFetch<MistakeListDto>("/api/v1/mistakes");
  },

  adminReviews(): Promise<AdminReviewsDto> {
    return apiFetch<AdminReviewsDto>("/api/v1/admin/reviews");
  },

  scoreReview(id: string, input: { score: number; feedback: string; reason: string }): Promise<unknown> {
    return apiFetch<unknown>(`/api/v1/admin/reviews/${encodeURIComponent(id)}/score`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  adminContent(): Promise<AdminContentListDto> {
    return apiFetch<AdminContentListDto>("/api/v1/admin/content");
  },

  importContent(stableId: string): Promise<unknown> {
    return apiFetch<unknown>("/api/v1/admin/import", {
      method: "POST",
      body: JSON.stringify({ stableId }),
    });
  },

  contentAction(stableId: string, action: "approve" | "publish" | "unpublish"): Promise<unknown> {
    return apiFetch<unknown>(`/api/v1/admin/content/${encodeURIComponent(stableId)}/${action}`, {
      method: "POST",
    });
  },
};
