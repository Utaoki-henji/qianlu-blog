export interface AdminApiRequestOptions {
  apiBase: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/** 管理后台公开接口 GET 请求：统一超时与错误信息 */
export async function adminApiGet<T>(path: string, options: AdminApiRequestOptions): Promise<T> {
  const { apiBase, timeoutMs = 5000, fetchImpl = fetch } = options;
  const res = await fetchImpl(`${apiBase}${path}`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`admin api ${path} -> HTTP ${res.status}`);
  return (await res.json()) as T;
}
