import {
  CronJobOrgRequestMethod,
  CronJobOrgRequestMethodValue,
} from "@/lib/cron/cronJobOrgClient";
import { CronJobHeaderPair } from "../types";

export interface ParsedCurlCommand {
  url: string;
  requestMethod: CronJobOrgRequestMethodValue;
  headers: CronJobHeaderPair[];
  body: string;
}

const METHOD_MAP: Record<string, CronJobOrgRequestMethodValue> = {
  GET: CronJobOrgRequestMethod.GET,
  POST: CronJobOrgRequestMethod.POST,
  OPTIONS: CronJobOrgRequestMethod.OPTIONS,
  HEAD: CronJobOrgRequestMethod.HEAD,
  PUT: CronJobOrgRequestMethod.PUT,
  DELETE: CronJobOrgRequestMethod.DELETE,
  TRACE: CronJobOrgRequestMethod.TRACE,
  CONNECT: CronJobOrgRequestMethod.CONNECT,
  PATCH: CronJobOrgRequestMethod.PATCH,
};

function tokenizeShellArgs(input: string): string[] {
  const normalized = input.replace(/\\\r?\n/g, " ").trim();
  const tokens: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (quote) {
      if (ch === "\\" && quote === '"' && i + 1 < normalized.length) {
        current += normalized[i + 1];
        i++;
        continue;
      }
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

/**
 * Phân tích chuỗi lệnh cURL thành thông số Cronjob (URL, Method, Headers, Body)
 */
export function parseCurlCommand(rawCurl: string): ParsedCurlCommand | null {
  const tokens = tokenizeShellArgs(rawCurl);
  if (tokens.length === 0) return null;

  let url = "";
  let explicitMethod: CronJobOrgRequestMethodValue | null = null;
  let body = "";
  const headers: CronJobHeaderPair[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (i === 0 && token.toLowerCase() === "curl") continue;

    if ((token === "-X" || token === "--request") && i + 1 < tokens.length) {
      const m = tokens[++i].toUpperCase();
      if (m in METHOD_MAP) explicitMethod = METHOD_MAP[m];
      continue;
    }

    if ((token === "-H" || token === "--header") && i + 1 < tokens.length) {
      const rawHeader = tokens[++i];
      const colonIdx = rawHeader.indexOf(":");
      if (colonIdx > 0) {
        headers.push({
          id: `curl-h-${headers.length + 1}`,
          key: rawHeader.slice(0, colonIdx).trim(),
          value: rawHeader.slice(colonIdx + 1).trim(),
        });
      }
      continue;
    }

    if (
      (token === "-d" ||
        token === "--data" ||
        token === "--data-raw" ||
        token === "--data-binary") &&
      i + 1 < tokens.length
    ) {
      body = tokens[++i];
      continue;
    }

    if (token === "--url" && i + 1 < tokens.length) {
      url = tokens[++i];
      continue;
    }

    if (!token.startsWith("-") && /^https?:\/\//i.test(token)) {
      url = token;
    }
  }

  if (!url) return null;

  const requestMethod =
    explicitMethod ??
    (body ? CronJobOrgRequestMethod.POST : CronJobOrgRequestMethod.GET);

  return {
    url,
    requestMethod,
    headers,
    body,
  };
}
