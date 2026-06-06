/**
 * 认证 HTTP 客户端
 *
 * 在 fetch 之上封装：
 * - 自动注入 Cookie 和 CSRF Token 请求头
 * - 自动添加 Origin / Referer
 * - 401 响应时触发认证刷新并重试一次
 * - 统一 JSON 解析和错误处理
 */

import type { AuthState, PlatformConfig, ApiResponse } from "./types.js";
import { refreshAuth } from "./auth.js";

// ============ 可刷新的认证状态 ============

/**
 * 可被刷新的认证引用（闭包捕获，client 和 auth 模块共享）
 */
interface RefreshableAuth {
  state: AuthState;
  refresh: () => Promise<AuthState>;
}

// ============ 请求选项 ============

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "HEAD";
  /** JSON 请求体 */
  body?: unknown;
  /** 额外的请求头 */
  headers?: Record<string, string>;
  /** 超时时间（毫秒），默认 30000 */
  timeout?: number;
  /** 是否自动刷新认证（401 时），默认 true */
  autoRefresh?: boolean;
}

// ============ 创建客户端 ============

export function createClient(
  config: PlatformConfig,
  initialAuth: AuthState
) {
  const auth: RefreshableAuth = {
    state: initialAuth,
    refresh: async () => {
      const newState = await refreshAuth(config);
      auth.state = newState;
      return newState;
    },
  };

  // ============ 请求头组装 ============

  function buildHeaders(customHeaders?: Record<string, string>): Record<string, string> {
    return {
      "Content-Type": "application/json",
      ...config.defaultHeaders,
      Cookie: auth.state.cookieHeader,
      "x-secsdk-csrf-token": auth.state.csrfToken,
      ...customHeaders,
    };
  }

  // ============ 核心请求 ============

  async function request<T = unknown>(
    path: string,
    opts: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const { method = "GET", body, headers: customHeaders, timeout = 30000, autoRefresh = true } = opts;

    const url = path.startsWith("http") ? path : `${config.baseUrl}${path}`;
    const headers = buildHeaders(customHeaders);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timer);

      // 401 → 刷新认证并重试一次
      if (response.status === 401 && autoRefresh) {
        console.log("🔄 认证已过期，尝试刷新...");
        await auth.refresh();

        // 更新请求头中的 Cookie 和 CSRF Token
        const retryHeaders = buildHeaders(customHeaders);
        const retryResponse = await fetch(url, {
          method,
          headers: retryHeaders,
          body: body ? JSON.stringify(body) : undefined,
        });
        return retryResponse.json() as Promise<ApiResponse<T>>;
      }

      // 非 JSON 响应
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(`非 JSON 响应 (status: ${response.status}, content-type: ${contentType})`);
      }

      const json = (await response.json()) as ApiResponse<T>;

      // API 层错误
      if (json.err_no !== undefined && json.err_no !== 0) {
        throw new Error(`API 错误 [${json.err_no}]: ${json.err_msg}`);
      }

      return json;
    } catch (err: any) {
      clearTimeout(timer);
      if (err.name === "AbortError") {
        throw new Error(`请求超时 (${timeout}ms): ${method} ${path}`);
      }
      throw err;
    }
  }

  // ============ 便捷方法 ============

  return {
    /** GET 请求 */
    get<T = unknown>(path: string, opts?: RequestOptions): Promise<ApiResponse<T>> {
      return request<T>(path, { ...opts, method: "GET" });
    },

    /** POST 请求 */
    post<T = unknown>(path: string, body: unknown, opts?: RequestOptions): Promise<ApiResponse<T>> {
      return request<T>(path, { ...opts, method: "POST", body });
    },

    /** PUT 请求 */
    put<T = unknown>(path: string, body: unknown, opts?: RequestOptions): Promise<ApiResponse<T>> {
      return request<T>(path, { ...opts, method: "PUT", body });
    },

    /** DELETE 请求 */
    delete<T = unknown>(path: string, opts?: RequestOptions): Promise<ApiResponse<T>> {
      return request<T>(path, { ...opts, method: "DELETE" });
    },

    /** 底层请求方法（暴露给特殊场景） */
    request,

    /** 获取当前认证状态（只读） */
    get auth(): Readonly<AuthState> {
      return auth.state;
    },

    /** 手动刷新认证 */
    refreshAuth: () => auth.refresh(),
  };
}

export type ApiClient = ReturnType<typeof createClient>;
