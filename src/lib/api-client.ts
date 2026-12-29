import { withBasePath } from "@/lib/base-path";

/**
 * Discriminated result returned by `apiRequest`, guaranteeing callers handle errors explicitly
 * without unhandled promise rejections or empty catch blocks.
 */
export type ApiResult<T> =
  | { ok: true; status: number; data: T; error: null }
  | { ok: false; status: number; data: null; error: string };

/**
 * Supported options for `apiRequest`.
 */
export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/**
 * Extracts a human-readable error message from a JSON API response body.
 */
function extractErrorMessage(payload: unknown, status: number): string {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const errVal = (payload as { error: unknown }).error;
    if (typeof errVal === "string" && errVal.trim().length > 0) {
      return errVal;
    }
    if (typeof errVal === "object" && errVal !== null) {
      return JSON.stringify(errVal);
    }
  }
  return `Request failed with status ${status}`;
}

/**
 * Performs a typed `fetch` against an app API route, automatically prepending `basePath`,
 * serializing plain-object bodies as JSON (passing `FormData` through untouched), safely parsing
 * responses, and logging failures consistently.
 */
export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const { method = "GET", body, headers = {}, signal } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const requestHeaders: Record<string, string> = { ...headers };

  let encodedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (isFormData) {
      encodedBody = body;
    } else if (typeof body === "string") {
      encodedBody = body;
    } else {
      requestHeaders["Content-Type"] = requestHeaders["Content-Type"] ?? "application/json";
      encodedBody = JSON.stringify(body);
    }
  }

  const url = withBasePath(path);
  try {
    const res = await fetch(url, {
      method,
      headers: requestHeaders,
      body: encodedBody,
      signal,
    });

    const contentType = res.headers.get("content-type") ?? "";
    let parsed: unknown = null;
    if (contentType.includes("application/json")) {
      try {
        parsed = await res.json();
      } catch (parseError: unknown) {
        console.error(`Failed to parse JSON response from ${method} ${url}:`, parseError);
      }
    }

    if (!res.ok) {
      const error = extractErrorMessage(parsed, res.status);
      console.error(`API error ${method} ${url} (${res.status}):`, error);
      return { ok: false, status: res.status, data: null, error };
    }

    return { ok: true, status: res.status, data: parsed as T, error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Network request failed";
    console.error(`Network error ${method} ${url}:`, error);
    return { ok: false, status: 0, data: null, error: message };
  }
}
