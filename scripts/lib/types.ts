/**
 * 公共类型定义
 *
 * 所有平台的认证、配置、发布结果共享这些类型。
 */

// ============ Cookie ============

export interface Cookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires: number; // Unix timestamp (秒)
  httpOnly: boolean;
  secure: boolean;
  sameSite: "Strict" | "Lax" | "None";
}

// ============ 认证 ============

export interface AuthState {
  /** 序列化后的 Cookie 字符串（用于 HTTP 请求头） */
  cookieHeader: string;
  /** CSRF Token（从 x-ware-csrf-token 响应头解析） */
  csrfToken: string;
  /** 会话 ID（从 CSRF 响应头解析） */
  sessionId: string;
  /** 认证是否通过验证 */
  isValid: boolean;
  /** 用户信息（验证成功后填充） */
  user?: {
    id: string;
    name: string;
    avatar?: string;
  };
}

// ============ 平台配置 ============

export interface PlatformAuthConfig {
  /** 检查登录状态的 API 端点（GET，返回 200 = 已登录） */
  checkEndpoint: string;
  /** 获取 CSRF Token 的端点（HEAD，token 在响应头） */
  csrfEndpoint: string;
  /** CSRF 版本号（请求头 x-secsdk-csrf-version） */
  csrfVersion: string;
}

export interface PlatformContentConfig {
  /** 创建草稿的端点 */
  createDraftEndpoint: string;
  /** 更新草稿的端点 */
  updateDraftEndpoint: string;
  /** 发布草稿的端点 */
  publishEndpoint: string;
  /** 获取分类列表的端点 */
  categoryEndpoint: string;
  /** 搜索标签的端点 */
  tagSearchEndpoint: string;
  /** 查询专栏列表的端点 */
  columnListEndpoint: string;
  /** 创建专栏的端点 */
  columnCreateEndpoint: string;
  /** 热门话题列表的端点 */
  themeHotEndpoint: string;
}

export interface PlatformConfig {
  /** 平台标识符（如 juejin, zhihu） */
  id: string;
  /** 平台中文名 */
  name: string;
  /** API 基础 URL */
  baseUrl: string;
  /** 默认请求头（Origin, Referer 等） */
  defaultHeaders: Record<string, string>;
  /** 认证相关端点 */
  auth: PlatformAuthConfig;
  /** 内容操作端点 */
  content: PlatformContentConfig;
  /** 应用 ID（部分平台在查询参数中需要） */
  appId?: number;
  /** 内容预处理 */
  preprocess: {
    /** 输出格式（掘金支持 markdown，知乎需 html） */
    outputFormat: "markdown" | "html";
  };
}

// ============ 发布结果 ============

export interface PublishResult {
  /** 平台标识符 */
  platform: string;
  /** 发布状态 */
  status: "success" | "failed";
  /** 文章 URL（成功时） */
  url?: string;
  /** 草稿 ID（成功时） */
  draftId?: string;
  /** 编辑页 URL（通常由 draftId 拼接） */
  editUrl?: string;
  /** 错误信息（失败时） */
  error?: string;
}

// ============ 标签/分类 ============

export interface CategoryInfo {
  id: string;
  name: string;
}

export interface TagInfo {
  id: string;
  name: string;
}

// ============ API 通用响应 ============

export interface ApiResponse<T = unknown> {
  err_no: number;
  err_msg: string;
  data: T;
}
