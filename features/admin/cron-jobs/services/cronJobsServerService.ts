import {
  CronJobOrgCreatePayload,
  CronJobOrgJobStatus,
  CronJobOrgRequestMethodValue,
  CronJobOrgSummary,
  CronJobOrgUpdatePayload,
  listCronJobsFromOrg,
} from "@/lib/cron/cronJobOrgClient";
import { logServerError } from "@/lib/utils";
import { CRON_HTTP_METHOD_NAMES } from "../constants";
import {
  CronJobPatchInput,
  CronJobTestRunInput,
  CronJobUpsertInput,
} from "../schemas/cronJobSchema";
import {
  AdminCronJobsPayload,
  CronJobsKpiSummary,
  CronJobTestRunResult,
} from "../types";

export function computeCronJobsKpi(
  jobs: CronJobOrgSummary[]
): CronJobsKpiSummary {
  const totalJobs = jobs.length;
  let enabledJobs = 0;
  let healthyJobs = 0;
  let failingJobs = 0;
  let executedCount = 0;
  let durationSum = 0;
  let durationCount = 0;
  let nextExecutionUnix: number | null = null;

  for (const job of jobs) {
    if (job.enabled) enabledJobs += 1;

    if (job.lastStatus !== CronJobOrgJobStatus.UNKNOWN) {
      executedCount += 1;
      if (job.lastStatus === CronJobOrgJobStatus.OK) {
        healthyJobs += 1;
      } else {
        failingJobs += 1;
      }
    }

    if (job.lastDuration > 0) {
      durationSum += job.lastDuration;
      durationCount += 1;
    }

    if (job.enabled && job.nextExecution && job.nextExecution > 0) {
      if (nextExecutionUnix === null || job.nextExecution < nextExecutionUnix) {
        nextExecutionUnix = job.nextExecution;
      }
    }
  }

  return {
    totalJobs,
    enabledJobs,
    disabledJobs: totalJobs - enabledJobs,
    healthyJobs,
    failingJobs,
    successRatePercent:
      executedCount > 0 ? Math.round((healthyJobs / executedCount) * 100) : 100,
    avgDurationMs:
      durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
    nextExecutionUnix,
  };
}

export async function getAdminCronJobsServer(options?: {
  bypassCache?: boolean;
}): Promise<AdminCronJobsPayload> {
  try {
    const data = await listCronJobsFromOrg(options);
    return {
      jobs: data.jobs,
      someFailed: data.someFailed,
      kpiSummary: computeCronJobsKpi(data.jobs),
      errorMessage: null,
    };
  } catch (err: unknown) {
    logServerError("[AdminCronJobs] Lỗi tải danh sách cronjob:", err);
    const error = err instanceof Error ? err : new Error(String(err));
    return {
      jobs: [],
      someFailed: false,
      kpiSummary: computeCronJobsKpi([]),
      errorMessage: error.message,
    };
  }
}

function buildHeadersDictionary(
  headersList: { key: string; value: string }[] | undefined,
  useSystemCronSecret?: boolean
): Record<string, string> {
  const result: Record<string, string> = {};
  if (headersList) {
    for (const pair of headersList) {
      const cleanKey = pair.key.trim();
      if (cleanKey) {
        result[cleanKey] = pair.value;
      }
    }
  }

  if (useSystemCronSecret) {
    const secret = process.env.CRON_SECRET?.trim();
    if (!secret) {
      throw new Error(
        "Biến môi trường CRON_SECRET chưa được cấu hình trên máy chủ."
      );
    }
    // Ghi đè mọi header Authorization cũ (kể cả chữ thường) để tránh trùng lặp
    for (const existingKey of Object.keys(result)) {
      if (existingKey.toLowerCase() === "authorization") {
        delete result[existingKey];
      }
    }
    result["Authorization"] = `Bearer ${secret}`;
  }

  return result;
}

export function mapUpsertInputToOrgPayload(
  input: CronJobUpsertInput
): CronJobOrgCreatePayload {
  const headers = buildHeadersDictionary(
    input.headers,
    input.useSystemCronSecret
  );

  return {
    title: input.title.trim(),
    url: input.url.trim(),
    enabled: input.enabled,
    saveResponses: input.saveResponses,
    requestMethod: input.requestMethod as CronJobOrgRequestMethodValue,
    requestTimeout: input.requestTimeout,
    redirectSuccess: input.redirectSuccess,
    schedule: input.schedule,
    auth: {
      enable: input.authEnable,
      user: input.authEnable ? input.authUser : "",
      password: input.authEnable ? input.authPassword : "",
    },
    notification: {
      onFailure: input.onFailure,
      onFailureCount: Math.max(1, Math.trunc(input.onFailureCount)),
      onSuccess: input.onSuccess,
      onDisable: input.onDisable,
    },
    extendedData: {
      headers,
      body: input.body ?? "",
    },
  };
}

export function mapPatchInputToOrgPayload(
  input: CronJobPatchInput
): CronJobOrgUpdatePayload {
  const payload: CronJobOrgUpdatePayload = {};

  if (input.title !== undefined) payload.title = input.title.trim();
  if (input.url !== undefined) payload.url = input.url.trim();
  if (input.enabled !== undefined) payload.enabled = input.enabled;
  if (input.saveResponses !== undefined) {
    payload.saveResponses = input.saveResponses;
  }
  if (input.requestMethod !== undefined) {
    payload.requestMethod =
      input.requestMethod as CronJobOrgRequestMethodValue;
  }
  if (input.requestTimeout !== undefined) {
    payload.requestTimeout = input.requestTimeout;
  }
  if (input.redirectSuccess !== undefined) {
    payload.redirectSuccess = input.redirectSuccess;
  }
  if (input.schedule !== undefined) payload.schedule = input.schedule;

  if (
    input.authEnable !== undefined ||
    input.authUser !== undefined ||
    input.authPassword !== undefined
  ) {
    const enabled = Boolean(input.authEnable);
    payload.auth = {
      enable: enabled,
      user: enabled ? (input.authUser ?? "") : "",
      password: enabled ? (input.authPassword ?? "") : "",
    };
  }

  if (
    input.onFailure !== undefined ||
    input.onFailureCount !== undefined ||
    input.onSuccess !== undefined ||
    input.onDisable !== undefined
  ) {
    payload.notification = {
      onFailure: Boolean(input.onFailure),
      onFailureCount: Math.max(1, Math.trunc(input.onFailureCount ?? 1)),
      onSuccess: Boolean(input.onSuccess),
      onDisable: Boolean(input.onDisable),
    };
  }

  if (
    input.headers !== undefined ||
    input.body !== undefined ||
    input.useSystemCronSecret
  ) {
    const headers = buildHeadersDictionary(
      input.headers,
      input.useSystemCronSecret
    );
    payload.extendedData = {
      headers,
      body: input.body ?? "",
    };
  }

  return payload;
}

export async function executeCronTestRunServer(
  input: CronJobTestRunInput
): Promise<CronJobTestRunResult> {
  const methodName =
    CRON_HTTP_METHOD_NAMES[
      input.requestMethod as CronJobOrgRequestMethodValue
    ] ?? "GET";

  const headersDict = buildHeadersDictionary(
    input.headers,
    input.useSystemCronSecret
  );
  const headers = new Headers();
  for (const [k, v] of Object.entries(headersDict)) {
    headers.set(k, v);
  }

  if (input.authEnable && input.authUser) {
    const encoded = Buffer.from(
      `${input.authUser}:${input.authPassword ?? ""}`
    ).toString("base64");
    headers.set("Authorization", `Basic ${encoded}`);
  }

  const canSendBody = !["GET", "HEAD"].includes(methodName) && Boolean(input.body);
  if (canSendBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const startedAt = Date.now();
  const timeoutMs = Math.min(30_000, Math.max(1000, input.requestTimeout * 1000));

  try {
    const res = await fetch(input.url.trim(), {
      method: methodName,
      headers,
      body: canSendBody ? input.body : undefined,
      redirect: input.redirectSuccess ? "manual" : "follow",
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

    const durationMs = Date.now() - startedAt;
    const responseHeaders: Record<string, string> = {};
    res.headers.forEach((val, key) => {
      responseHeaders[key] = val;
    });

    const rawBody = await res.text();
    const responseBodyPreview = rawBody.slice(0, 10_000);
    const isRedirectOk =
      input.redirectSuccess && res.status >= 300 && res.status < 400;

    return {
      ok: res.ok || isRedirectOk,
      httpStatus: res.status,
      statusText: res.statusText || "",
      durationMs,
      responseHeaders,
      responseBodyPreview,
      errorMessage: null,
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return {
      ok: false,
      httpStatus: 0,
      statusText: "Lỗi kết nối / Timeout",
      durationMs: Date.now() - startedAt,
      responseHeaders: {},
      responseBodyPreview: "",
      errorMessage: error.message,
    };
  }
}
