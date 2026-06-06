/**
 * Cookie 管理模块
 *
 * 负责：
 * 1. 从 Playwright persistent browser profile 提取 Cookie
 * 2. 通过 API 调试验证 Cookie 是否有效
 * 3. Cookie 过期时打开浏览器，让用户扫码重新登录
 *
 * 认证数据缓存在 ~/.cross-publish/auth/{platform}.json，避免每次都启动 Playwright。
 */

import { chromium } from "playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import type { AuthState, Cookie, PlatformConfig } from "./types.js";

const HOME = process.env.HOME || "~";
const BROWSER_PROFILE_DIR = resolve(HOME, ".cross-publish/browser-profile");
const AUTH_CACHE_DIR = resolve(HOME, ".cross-publish/auth");

// ============ Cookie 提取 ============

/**
 * 从 Playwright persistent context 提取 Cookie
 */
async function extractCookiesFromProfile(): Promise<Cookie[]> {
  const context = await chromium.launchPersistentContext(BROWSER_PROFILE_DIR, {
    headless: true, // 无头模式提取 Cookie
    viewport: { width: 1280, height: 800 },
  });

  try {
    const cookies = await context.cookies();
    return cookies.map((c) => ({
      name: c.name,
      value: c.value,
      domain: c.domain,
      path: c.path,
      expires: c.expires, // Playwright 返回 Unix timestamp (秒)
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: (c.sameSite as "Strict" | "Lax" | "None") || "Lax",
    }));
  } finally {
    await context.close();
  }
}

/**
 * 将 Cookie 数组序列化为 HTTP Cookie 请求头
 */
function serializeCookies(cookies: Cookie[]): string {
  return cookies
    .filter((c) => !c.httpOnly || c.name.startsWith("session"))
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}

// ============ 缓存管理 ============

function cacheFilePath(platformId: string): string {
  return resolve(AUTH_CACHE_DIR, `${platformId}.json`);
}

async function loadFromCache(platformId: string): Promise<AuthState | null> {
  const path = cacheFilePath(platformId);
  if (!existsSync(path)) return null;

  try {
    const data = await readFile(path, "utf-8");
    return JSON.parse(data) as AuthState;
  } catch {
    return null;
  }
}

async function saveToCache(platformId: string, state: AuthState): Promise<void> {
  await mkdir(AUTH_CACHE_DIR, { recursive: true });
  await writeFile(cacheFilePath(platformId), JSON.stringify(state, null, 2));
}

// ============ CSRF Token ============

/**
 * 从平台获取 CSRF Token
 *
 * 掘金 CSRF 令牌在 HEAD 请求的响应头中：
 * x-ware-csrf-token: 0,{token},86370000,success,{session_id}
 */
async function fetchCsrfToken(
  config: PlatformConfig,
  cookieHeader: string
): Promise<{ csrfToken: string; sessionId: string }> {
  const response = await fetch(`${config.baseUrl}${config.auth.csrfEndpoint}`, {
    method: "HEAD",
    headers: {
      ...config.defaultHeaders,
      Cookie: cookieHeader,
      "x-secsdk-csrf-request": "1",
      "x-secsdk-csrf-version": config.auth.csrfVersion,
    },
  });

  const csrfRaw = response.headers.get("x-ware-csrf-token");
  if (!csrfRaw) {
    throw new Error("未获取到 CSRF Token（x-ware-csrf-token 响应头为空）");
  }

  // 格式: 0,{token},86370000,success,{session_id}
  const parts = csrfRaw.split(",");
  if (parts.length < 2) {
    throw new Error(`CSRF Token 格式异常: ${csrfRaw}`);
  }

  return {
    csrfToken: parts[1],
    sessionId: parts[4] || "",
  };
}

// ============ 认证验证 ============

/**
 * 调用平台检查接口验证 Cookie 是否有效
 */
async function validateAuth(
  config: PlatformConfig,
  cookieHeader: string
): Promise<{ isValid: boolean; user?: AuthState["user"] }> {
  try {
    const response = await fetch(`${config.baseUrl}${config.auth.checkEndpoint}`, {
      method: "GET",
      headers: {
        ...config.defaultHeaders,
        Cookie: cookieHeader,
      },
      redirect: "manual",
    });

    if (response.status !== 200) {
      return { isValid: false };
    }

    const body = (await response.json()) as Record<string, unknown>;
    // 掘金风格: { err_no: 0, err_msg: "success", data: { user_id, user_name, avatar_large } }
    // 其他平台可能不同，这里做宽松判断
    if (body.err_no !== undefined && body.err_no !== 0) {
      return { isValid: false };
    }

    const data = body.data as Record<string, unknown> | undefined;
    return {
      isValid: true,
      user: data
        ? {
            id: String(data.user_id || data.userId || ""),
            name: String(data.user_name || data.userName || ""),
            avatar: String(data.avatar_large || data.avatar || ""),
          }
        : undefined,
    };
  } catch {
    return { isValid: false };
  }
}

// ============ 浏览器扫码刷新 ============

/**
 * 打开有头浏览器，等待用户扫码登录
 *
 * 用户在浏览器中完成登录后按 Enter 继续，脚本提取新 Cookie。
 */
async function refreshViaBrowser(config: PlatformConfig): Promise<AuthState> {
  console.log("🔐 需要重新登录，正在打开浏览器...");
  console.log("   请在浏览器中扫码登录，登录成功后回到终端按 Enter");

  const context = await chromium.launchPersistentContext(BROWSER_PROFILE_DIR, {
    headless: false,
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();
  await page.goto("https://juejin.cn", { waitUntil: "domcontentloaded" });

  // 等待用户按 Enter
  console.log("\n⏳ 等待登录完成...（完成后在此终端按 Enter）");
  await waitForEnter();

  // 提取 Cookie
  const cookies = await context.cookies();
  const cookieHeader = serializeCookies(
    cookies.map((c) => ({
      name: c.name,
      value: c.value,
      domain: c.domain,
      path: c.path,
      expires: c.expires,
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: (c.sameSite as "Strict" | "Lax" | "None") || "Lax",
    }))
  );

  await context.close();

  // 验证认证
  const { isValid, user } = await validateAuth(config, cookieHeader);
  if (!isValid) {
    throw new Error("登录验证失败：Cookie 提取后仍无法通过 API 验证，请重试");
  }

  // 获取 CSRF Token
  const { csrfToken, sessionId } = await fetchCsrfToken(config, cookieHeader);

  const state: AuthState = {
    cookieHeader,
    csrfToken,
    sessionId,
    isValid: true,
    user,
  };

  // 缓存
  await saveToCache(config.id, state);
  console.log(`✅ 登录成功，认证信息已缓存 (用户: ${user?.name})`);

  return state;
}

/**
 * 等待用户在终端按 Enter
 */
function waitForEnter(): Promise<void> {
  return new Promise((resolve) => {
    const { stdin } = process;
    if (!stdin.isTTY) {
      // 非交互模式，等待 60 秒后继续
      console.log("   (非交互终端，等待 60 秒...)");
      setTimeout(resolve, 60000);
      return;
    }

    stdin.setRawMode(true);
    stdin.resume();
    stdin.once("data", () => {
      stdin.setRawMode(false);
      stdin.pause();
      resolve();
    });
  });
}

// ============ 主入口 ============

/**
 * 加载认证状态
 *
 * 优先级：缓存（AuthState JSON）→ Browser Profile（Playwright Cookies）→ 浏览器扫码
 */
export async function loadAuth(
  config: PlatformConfig,
  options: { forceRefresh?: boolean } = {}
): Promise<AuthState> {
  // 1. 检查缓存
  if (!options.forceRefresh) {
    const cached = await loadFromCache(config.id);
    if (cached) {
      // 快速验证
      const { isValid } = await validateAuth(config, cached.cookieHeader);
      if (isValid) {
        console.log(`✅ 使用缓存的认证信息 (用户: ${cached.user?.name || "未知"})`);
        return cached;
      }
      console.log("⏰ 缓存认证已过期，重新提取...");
    }
  }

  // 2. 从 Browser Profile 提取
  try {
    const cookies = await extractCookiesFromProfile();
    if (cookies.length > 0) {
      const cookieHeader = serializeCookies(cookies);
      const { isValid, user } = await validateAuth(config, cookieHeader);

      if (isValid) {
        const { csrfToken, sessionId } = await fetchCsrfToken(config, cookieHeader);
        const state: AuthState = {
          cookieHeader,
          csrfToken,
          sessionId,
          isValid: true,
          user,
        };
        await saveToCache(config.id, state);
        console.log(`✅ 从浏览器提取认证信息 (用户: ${user?.name || "未知"})`);
        return state;
      }
      console.log("⏰ 浏览器 Cookie 已过期，需要重新登录");
    }
  } catch (err: any) {
    console.log(`⚠️  从浏览器提取 Cookie 失败: ${err.message}`);
  }

  // 3. 打开浏览器扫码
  return refreshViaBrowser(config);
}

/**
 * 刷新认证（强制打开浏览器扫码）
 */
export async function refreshAuth(config: PlatformConfig): Promise<AuthState> {
  return refreshViaBrowser(config);
}

/**
 * 从 Playwright 持久化 Context 提取原始 Cookie（用于自定义场景）
 */
export async function extractCookies(): Promise<Cookie[]> {
  return extractCookiesFromProfile();
}
