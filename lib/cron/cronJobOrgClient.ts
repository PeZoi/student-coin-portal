/**
 * REST API Client cho dịch vụ cron-job.org (https://api.cron-job.org)
 * - Đọc API Key từ biến môi trường process.env.CRONJOB_ORG
 * - Có Server In-Memory Cache (45s) cho danh sách jobs nhằm bảo vệ quota 100 req/ngày của gói miễn phí
 * - Chỉ chạy trên Server (API Routes / Server Components)
 */

const CRON_JOB_ORG_API_BASE = "https://api.cron-job.org";
const JOBS_LIST_CACHE_TTL_MS = 45_000;

export const CronJobOrgRequestMethod = {
  GET: 0,
  POST: 1,
  OPTIONS: 2,
  HEAD: 3,
  PUT: 4,
  DELETE: 5,
  TRACE: 6,
  CONNECT: 7,
  PATCH: 8,
} as const;

export type CronJobOrgRequestMethodValue =
  (typeof CronJobOrgRequestMethod)[keyof typeof CronJobOrgRequestMethod];

export const CronJobOrgJobStatus = {
  UNKNOWN: 0,
  OK: 1,
  FAILED_DNS: 2,
  FAILED_CONNECT: 3,
  FAILED_HTTP: 4,
  FAILED_TIMEOUT: 5,
  FAILED_SIZE: 6,
  FAILED_URL: 7,
  FAILED_INTERNAL: 8,
  FAILED_UNKNOWN: 9,
  FAILED_CHALLENGE: 10,
} as const;

export type CronJobOrgJobStatusValue =
  (typeof CronJobOrgJobStatus)[keyof typeof CronJobOrgJobStatus];

export interface CronJobOrgSchedule {
  timezone: string;
  expiresAt: number; // YYYYMMDDhhmmss hoặc 0 nếu không hết hạn
  hours: number[]; // [-1] = mỗi giờ, hoặc 0..23
  mdays: number[]; // [-1] = mỗi ngày, hoặc 1..31
  minutes: number[]; // [-1] = mỗi phút, hoặc 0..59
  months: number[]; // [-1] = mỗi tháng, hoặc 1..12
  wdays: number[]; // [-1] = mỗi ngày trong tuần, hoặc 0..6 (0=CN)
}

export interface CronJobOrgAuth {
  enable: boolean;
  user: string;
  password: string;
}

export interface CronJobOrgNotification {
  onFailure: boolean;
  onFailureCount: number;
  onSuccess: boolean;
  onDisable: boolean;
}

export interface CronJobOrgExtendedData {
  headers?: Record<string, string>;
  body?: string;
}

export interface CronJobOrgSummary {
  jobId: number;
  enabled: boolean;
  title: string;
  saveResponses: boolean;
  url: string;
  lastStatus: CronJobOrgJobStatusValue;
  lastDuration: number; // ms
  lastExecution: number; // unix seconds
  nextExecution: number | null; // unix seconds
  type: number;
  requestTimeout: number;
  redirectSuccess: boolean;
  folderId: number;
  schedule: CronJobOrgSchedule;
  requestMethod: CronJobOrgRequestMethodValue;
}

export interface CronJobOrgDetailed extends CronJobOrgSummary {
  auth: CronJobOrgAuth;
  notification: CronJobOrgNotification;
  extendedData: CronJobOrgExtendedData;
}

export interface CronJobOrgListResponse {
  jobs: CronJobOrgSummary[];
  someFailed: boolean;
}

export interface CronJobOrgHistoryStats {
  nameLookup?: number;
  connect?: number;
  appConnect?: number;
  preTransfer?: number;
  startTransfer?: number;
  total?: number;
}

export interface CronJobOrgHistoryItem {
  jobLogId: number;
  jobId: number;
  identifier: string;
  date: number; // unix seconds (thời điểm chạy thực tế)
  datePlanned: number; // unix seconds (thời điểm dự kiến -> jitter = date - datePlanned)
  jitter: number; // ms
  url: string;
  duration: number; // ms
  status: CronJobOrgJobStatusValue;
  statusText: string;
  httpStatus: number;
  stats?: CronJobOrgHistoryStats;
}

export interface CronJobOrgHistoryDetail extends CronJobOrgHistoryItem {
  headers?: string | null;
  body?: string | null;
}

export interface CronJobOrgHistoryResponse {
  history: CronJobOrgHistoryItem[];
  predictions: number[]; // Tối đa 3 mốc Unix timestamp sắp chạy tiếp theo
}

export interface CronJobOrgCreatePayload {
  url: string;
  title?: string;
  enabled?: boolean;
  saveResponses?: boolean;
  requestTimeout?: number;
  redirectSuccess?: boolean;
  folderId?: number;
  requestMethod?: CronJobOrgRequestMethodValue;
  schedule?: CronJobOrgSchedule;
  auth?: CronJobOrgAuth;
  notification?: CronJobOrgNotification;
  extendedData?: CronJobOrgExtendedData;
}

export type CronJobOrgUpdatePayload = Partial<CronJobOrgCreatePayload>;

interface CacheEntry {
  data: CronJobOrgListResponse;
  expiresAt: number;
}

let jobsListCache: CacheEntry | null = null;

function getCronJobOrgApiKey(): string {
  const apiKey = process.env.CRONJOB_ORG?.trim();
  if (!apiKey) {
    throw new Error(
      "Biến môi trường CRONJOB_ORG chưa được cấu hình. Vui lòng thêm API Key của cron-job.org vào .env."
    );
  }
  return apiKey;
}

export function invalidateCronJobsOrgCache(): void {
  jobsListCache = null;
}

async function cronJobOrgFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const apiKey = getCronJobOrgApiKey();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${apiKey}`);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${CRON_JOB_ORG_API_BASE}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let errorDetail = "";
    try {
      const text = await res.text();
      errorDetail = text.slice(0, 300);
    } catch {
      errorDetail = "";
    }

    if (res.status === 401 || res.status === 403) {
      throw new Error(
        "API Key CRONJOB_ORG không hợp lệ hoặc bị từ chối quyền truy cập (401/403)."
      );
    }
    if (res.status === 404) {
      throw new Error("Không tìm thấy Cronjob hoặc lịch sử tương ứng trên cron-job.org (404).");
    }
    if (res.status === 429) {
      throw new Error(
        "Đã chạm giới hạn tần suất / quota API hàng ngày của cron-job.org (429). Vui lòng thử lại sau ít phút."
      );
    }

    throw new Error(
      `cron-job.org phản hồi lỗi HTTP ${res.status}${errorDetail ? `: ${errorDetail}` : ""}`
    );
  }

  const rawText = await res.text();
  if (!rawText.trim()) {
    return {} as T;
  }

  return JSON.parse(rawText) as T;
}

export async function listCronJobsFromOrg(options?: {
  bypassCache?: boolean;
}): Promise<CronJobOrgListResponse> {
  const now = Date.now();
  if (!options?.bypassCache && jobsListCache && jobsListCache.expiresAt > now) {
    return jobsListCache.data;
  }

  const data = await cronJobOrgFetch<CronJobOrgListResponse>("/jobs", {
    method: "GET",
  });

  const normalized: CronJobOrgListResponse = {
    jobs: Array.isArray(data.jobs) ? data.jobs : [],
    someFailed: Boolean(data.someFailed),
  };

  jobsListCache = {
    data: normalized,
    expiresAt: now + JOBS_LIST_CACHE_TTL_MS,
  };

  return normalized;
}

export async function getCronJobDetailsFromOrg(
  jobId: number
): Promise<CronJobOrgDetailed> {
  const data = await cronJobOrgFetch<{ jobDetails: CronJobOrgDetailed }>(
    `/jobs/${jobId}`,
    { method: "GET" }
  );
  if (!data?.jobDetails) {
    throw new Error("Không nhận được dữ liệu chi tiết Cronjob từ cron-job.org.");
  }
  return data.jobDetails;
}

export async function createCronJobOnOrg(
  job: CronJobOrgCreatePayload
): Promise<{ jobId: number }> {
  const data = await cronJobOrgFetch<{ jobId: number }>("/jobs", {
    method: "PUT",
    body: JSON.stringify({ job }),
  });
  invalidateCronJobsOrgCache();
  return data;
}

export async function updateCronJobOnOrg(
  jobId: number,
  job: CronJobOrgUpdatePayload
): Promise<void> {
  await cronJobOrgFetch<Record<string, unknown>>(`/jobs/${jobId}`, {
    method: "PATCH",
    body: JSON.stringify({ job }),
  });
  invalidateCronJobsOrgCache();
}

export async function deleteCronJobOnOrg(jobId: number): Promise<void> {
  await cronJobOrgFetch<Record<string, unknown>>(`/jobs/${jobId}`, {
    method: "DELETE",
  });
  invalidateCronJobsOrgCache();
}

export async function getCronJobHistoryFromOrg(
  jobId: number
): Promise<CronJobOrgHistoryResponse> {
  const data = await cronJobOrgFetch<CronJobOrgHistoryResponse>(
    `/jobs/${jobId}/history`,
    { method: "GET" }
  );
  return {
    history: Array.isArray(data.history) ? data.history : [],
    predictions: Array.isArray(data.predictions) ? data.predictions : [],
  };
}

export async function getCronJobHistoryDetailFromOrg(
  jobId: number,
  identifier: string
): Promise<CronJobOrgHistoryDetail> {
  const data = await cronJobOrgFetch<{ jobHistoryDetails: CronJobOrgHistoryDetail }>(
    `/jobs/${jobId}/history/${encodeURIComponent(identifier)}`,
    { method: "GET" }
  );
  if (!data?.jobHistoryDetails) {
    throw new Error("Không nhận được chi tiết lịch sử thực thi từ cron-job.org.");
  }
  return data.jobHistoryDetails;
}
