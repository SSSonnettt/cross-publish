/**
 * 掘金文章发布脚本 (API 驱动)
 *
 * 用法:
 *   # 创建草稿并发布
 *   npx tsx scripts/juejin/publish.ts \
 *     --title "文章标题" \
 *     --file /path/to/content.md \
 *     --category "前端" \
 *     --tags "React,TypeScript,前端" \
 *     --publish
 *
 *   # 带封面图
 *   npx tsx scripts/juejin/publish.ts \
 *     --title "文章标题" \
 *     --file /path/to/content.md \
 *     --category "前端" \
 *     --tags "React,TypeScript,前端" \
 *     --cover "https://example.com/cover.png" \
 *     --publish
 *
 *   # 更新已有草稿并发布
 *   npx tsx scripts/juejin/publish.ts \
 *     --draft-id "7647833609148399616" \
 *     --title "更新后的标题" \
 *     --file /path/to/content.md \
 *     --category "前端" \
 *     --tags "React,TypeScript,前端" \
 *     --publish
 *
 * 可选参数:
 *   --summary <摘要>        自定义摘要（默认从正文提取，最少50字）
 *   --cover <URL>           封面图 URL
 *   --column-id <id>        专栏 ID（投稿到指定专栏）
 *   --theme-ids <id1,id2>   创作话题 ID（逗号分隔）
 *   --draft-id <id>         更新已有草稿
 *   --publish               创建/更新草稿后自动发布
 *   --force-refresh         强制重新扫码登录
 *   --dry-run               仅验证，不实际创建草稿
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { config } from "./config.js";
import { loadAuth, extractCookies } from "../lib/auth.js";
import { createClient } from "../lib/api-client.js";
import type {
  CategoryItem,
  TagResultItem,
  ThemeResultItem,
  DraftRequest,
  CreateDraftData,
  PublishRequest,
  PublishData,
} from "./schema.js";

// ============ 参数解析 ============

interface PublishArgs {
  title: string;
  file: string;
  category: string;
  tags: string;
  summary?: string;
  cover?: string;
  columnId?: string;
  themeIds?: string;
  draftId?: string;
  forceRefresh?: boolean;
  dryRun?: boolean;
  publish?: boolean;
}

function parseArgs(): PublishArgs {
  const args = process.argv.slice(2);
  const parsed: Record<string, string> = {};
  const flags: Record<string, boolean> = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--force-refresh") {
      flags.forceRefresh = true;
    } else if (args[i] === "--dry-run") {
      flags.dryRun = true;
    } else if (args[i] === "--publish") {
      flags.publish = true;
    } else if (args[i].startsWith("--")) {
      const key = args[i].replace(/^--/, "");
      parsed[key] = args[i + 1] || "";
      i++;
    }
  }

  if (!parsed.title || !parsed.file || !parsed.category || !parsed.tags) {
    console.error(
      "用法: npx tsx scripts/juejin/publish.ts --title <标题> --file <内容文件> --category <分类> --tags <标签1,标签2>"
    );
    console.error("");
    console.error("可选参数:");
    console.error("  --publish               创建草稿后自动发布");
    console.error("  --cover <URL>           封面图 URL");
    console.error("  --column-id <id>        投稿到指定专栏");
    console.error("  --theme-ids <id1,id2>   创作话题 ID（逗号分隔）");
    console.error("  --draft-id <id>         更新已有草稿（而非创建新草稿）");
    console.error("  --summary <摘要>        自定义摘要（默认从正文首段提取，最少50字）");
    console.error("  --force-refresh         强制重新扫码登录");
    console.error("  --dry-run               仅验证，不实际创建草稿");
    process.exit(1);
  }

  // 映射 kebab-case CLI 参数到 camelCase 字段
  return {
    title: parsed.title,
    file: parsed.file,
    category: parsed.category,
    tags: parsed.tags,
    summary: parsed.summary,
    cover: parsed.cover,
    columnId: parsed["column-id"],
    themeIds: parsed["theme-ids"],
    draftId: parsed["draft-id"],
    ...flags,
  } as PublishArgs;
}

// ============ web_id 提取 ============

async function extractWebId(cookieHeader?: string): Promise<string> {
  // 优先从传入的 cookieHeader 中提取（避免重复启动浏览器）
  // 注意：掘金 Cookie 中的 tea_cookie_tokens 是双重 URL 编码的
  if (cookieHeader) {
    const match = cookieHeader.match(/__tea_cookie_tokens_2608=([^;]+)/);
    if (match) {
      const singleDecoded = decodeURIComponent(match[1]);
      const doubleDecoded = decodeURIComponent(singleDecoded);
      const webMatch = doubleDecoded.match(/"web_id"%3A%22(\d+)%22/);
      if (webMatch) return webMatch[1];
    }
  }
  // fallback: 从浏览器 Profile 中提取 Cookie（会启动 headless 浏览器）
  try {
    const cookies = await extractCookies();
    const tokenCookie = cookies.find((c) =>
      c.name.includes("tea_cookie_tokens")
    );
    if (tokenCookie) {
      const decoded = decodeURIComponent(tokenCookie.value);
      const webMatch = decoded.match(/"web_id"%22%3A%22(\d+)%22/);
      if (webMatch) return webMatch[1];
    }
  } catch {
    // 提取失败不影响草稿创建/更新
  }
  return "";
}

function apiQuery(webId: string, extra?: Record<string, string>): string {
  const params = new URLSearchParams();
  if (config.appId) params.set("aid", String(config.appId));
  if (webId) params.set("uuid", webId);
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      params.set(k, v);
    }
  }
  return params.toString();
}

// ============ 分类解析 ============

async function resolveCategoryId(
  client: ReturnType<typeof createClient>,
  categoryName: string
): Promise<string> {
  console.log(`📂 查询分类: ${categoryName}`);

  const response = await client.get<CategoryItem[]>(
    config.content.categoryEndpoint
  );

  const categories = response.data;
  if (!categories || categories.length === 0) {
    throw new Error("获取分类列表为空");
  }

  const matched = categories.find((c) => c.category_name === categoryName);
  if (!matched) {
    const available = categories.map((c) => c.category_name).join(", ");
    throw new Error(`未找到分类 "${categoryName}"。可用分类: ${available}`);
  }

  console.log(`   ✅ 分类 ID: ${matched.category_id} (${matched.category_name})`);
  return matched.category_id;
}

// ============ 标签解析 ============

async function resolveTagIds(
  client: ReturnType<typeof createClient>,
  tagNames: string[]
): Promise<string[]> {
  console.log(`🏷️  查询标签: ${tagNames.join(", ")}`);

  const tagIds: string[] = [];

  for (const name of tagNames) {
    try {
      const response = await client.post<TagResultItem[]>(
        config.content.tagSearchEndpoint,
        { key_word: name }
      );

      const items = response.data || [];
      if (items.length === 0) {
        console.warn(`   ⚠️  未找到标签 "${name}"，将跳过`);
        continue;
      }

      const exactMatch = items.find((item) => item.tag?.tag_name === name);
      if (exactMatch) {
        tagIds.push(exactMatch.tag?.tag_id || exactMatch.tag_id);
        console.log(`   ✅ ${name} → ${exactMatch.tag?.tag_id || exactMatch.tag_id}`);
      } else {
        const first = items[0];
        const tagName = first.tag?.tag_name || "未知";
        const tagId = first.tag?.tag_id || first.tag_id;
        tagIds.push(tagId);
        console.log(`   ⚠️  "${name}" 精确匹配失败，使用 "${tagName}" → ${tagId}`);
      }
    } catch (err: any) {
      console.warn(`   ⚠️  搜索标签 "${name}" 失败: ${err.message}`);
    }
  }

  if (tagIds.length === 0) {
    throw new Error("至少需要一个有效的标签");
  }

  return tagIds;
}

// ============ 摘要提取 ============

/**
 * 从 Markdown 正文首段提取摘要（最少 50 字，最多 200 字）
 *
 * 如果正文首段字数不足 50，会尝试拼接多段直到满足最低字数要求。
 */
function extractSummary(content: string): string {
  const lines = content.split("\n");
  const paragraphs: string[] = [];
  let current = "";

  for (const line of lines) {
    const trimmed = line.trim();

    // 遇到标题或分隔符时，将当前段落保存后继续
    if (trimmed.startsWith("#") || trimmed.startsWith("---")) {
      if (current) {
        paragraphs.push(current.trim());
        current = "";
      }
      continue;
    }
    // 跳过代码块、图片、引用、空行
    if (
      trimmed.startsWith("```") ||
      trimmed.startsWith(">") ||
      trimmed.startsWith("!") ||
      trimmed === ""
    ) {
      if (current) {
        paragraphs.push(current.trim());
        current = "";
      }
      continue;
    }
    current += (current ? " " : "") + trimmed;
  }
  if (current) {
    paragraphs.push(current.trim());
  }

  // 拼接段落直到满足最低字数
  let summary = "";
  for (const p of paragraphs) {
    summary += (summary ? " " : "") + p;
    if (summary.length >= 50) break;
  }

  // 如果全文都不足 50 字，返回全部内容
  return summary.slice(0, 200).trim();
}

// ============ 话题匹配 ============

/**
 * 从热门话题列表中匹配最佳话题
 *
 * 策略：
 * 1. 用文章标签逐一搜索话题
 * 2. 精确匹配优先
 * 3. 无匹配时返回第一个热门话题（确保发布时话题不为空）
 */
function matchThemes(
  hotThemes: ThemeResultItem[],
  tagNames: string[],
  categoryName: string
): string[] {
  if (hotThemes.length === 0) return [];

  // 用标签名搜索匹配话题（数据嵌套在 theme 字段中）
  for (const tag of tagNames) {
    const matched = hotThemes.find(
      (item) =>
        item.theme?.name?.includes(tag) || tag.includes(item.theme?.name ?? "")
    );
    if (matched) return [matched.theme.theme_id];
  }

  // 用分类名搜索
  const categoryMatch = hotThemes.find(
    (item) =>
      item.theme?.name?.includes(categoryName) ||
      categoryName.includes(item.theme?.name ?? "")
  );
  if (categoryMatch) return [categoryMatch.theme.theme_id];

  // 无匹配时返回第一个热门话题（确保发布必选话题的要求）
  return [hotThemes[0].theme.theme_id];
}

/**
 * 查询热门话题并自动匹配
 */
async function resolveThemes(
  client: ReturnType<typeof createClient>,
  webId: string,
  tagNames: string[],
  categoryName: string,
  explicitThemeIds?: string
): Promise<string[]> {
  // 如果用户显式指定了话题，直接使用
  if (explicitThemeIds) {
    const ids = explicitThemeIds.split(",").map((t) => t.trim()).filter(Boolean);
    console.log(`💬 话题: ${ids.join(", ")} (手动指定)`);
    return ids;
  }

  console.log(`💬 自动匹配话题...`);

  const query = apiQuery(webId);
  const endpoint = config.content.themeHotEndpoint + (query ? `?${query}` : "");

  try {
    const response = await client.post<ThemeResultItem[]>(endpoint, {
      keyword: "",
      cursor: "0",
      limit: 10,
      theme_type: 1,
    });

    const themes = response.data || [];
    if (themes.length === 0) {
      console.warn(`   ⚠️  未获取到热门话题`);
      return [];
    }

    const matched = matchThemes(themes, tagNames, categoryName);
    const themeName = themes.find((item) => item.theme.theme_id === matched[0])?.theme?.name;
    console.log(`   ✅ 匹配话题: "${themeName}" → ${matched[0]}`);
    return matched;
  } catch (err: any) {
    console.warn(`   ⚠️  话题查询失败: ${err.message}，将不设置话题`);
    return [];
  }
}

// ============ 构建请求 ============

function buildDraftRequest(
  args: PublishArgs,
  content: string,
  categoryId: string,
  tagIds: string[],
  summary: string,
  themeIds: string[],
  draftId?: string
): DraftRequest {
  return {
    category_id: categoryId,
    tag_ids: tagIds,
    title: args.title,
    brief_content: summary,
    mark_content: content,
    edit_type: 10,
    cover_image: args.cover || "",
    link_url: "",
    is_gfw: 0,
    is_english: 0,
    is_original: 1,
    html_content: "deprecated",
    theme_ids: themeIds,
    pics: [],
    ...(draftId ? { id: draftId } : {}),
  };
}

// ============ 发布草稿 ============

async function publishDraft(
  client: ReturnType<typeof createClient>,
  draftId: string,
  webId: string,
  content: string,
  args: PublishArgs,
  themeIds: string[]
): Promise<string> {
  console.log(`\n🚀 发布草稿...`);

  const query = apiQuery(webId);
  const endpoint = config.content.publishEndpoint + (query ? `?${query}` : "");

  const columnIds = args.columnId ? [args.columnId] : [];

  const publishReq: PublishRequest = {
    draft_id: draftId,
    sync_to_org: false,
    column_ids: columnIds,
    theme_ids: themeIds,
    origin_word_count: content.length,
  };

  const response = await client.post<PublishData>(endpoint, publishReq);

  const articleId = response.data?.article_id;
  if (!articleId) {
    throw new Error(
      `发布失败：响应中未找到文章 ID。响应: ${JSON.stringify(response)}`
    );
  }

  const articleUrl = `https://juejin.cn/post/${articleId}`;
  console.log(`✅ 发布成功! 🔗 ${articleUrl}`);
  return articleUrl;
}

// ============ 主流程 ============

async function main(args: PublishArgs): Promise<string> {
  const tagList = args.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  // 1. 加载认证
  console.log("🔐 加载认证信息...");
  const auth = await loadAuth(config, { forceRefresh: args.forceRefresh });
  console.log(`   ✅ 已登录 (用户: ${auth.user?.name || "未知"})`);

  // 2. 创建客户端
  const client = createClient(config, auth);

  // 3. 读取文章内容
  const filePath = resolve(args.file);
  const content = await readFile(filePath, "utf-8");
  const summary = args.summary || extractSummary(content);

  // 摘要长度检查
  if (summary.length < 50) {
    console.warn(
      `   ⚠️  摘要仅 ${summary.length} 字（建议 ≥ 50 字），正文内容较少，已使用全文`
    );
  }

  console.log(`\n📄 标题: ${args.title}`);
  console.log(`📝 正文: ${content.length} 字符`);
  console.log(`📝 摘要: ${summary.length} 字`);
  console.log(`🏷️  标签: ${tagList.join(", ")}`);
  console.log(`📂 分类: ${args.category}`);
  if (args.cover) console.log(`🖼️  封面: ${args.cover}`);
  if (args.columnId) console.log(`📰 专栏: ${args.columnId}`);
  if (args.themeIds) console.log(`💬 话题: ${args.themeIds}`);
  if (args.draftId) console.log(`📝 更新草稿: ${args.draftId}`);
  if (args.publish) console.log(`🚀 模式: 创建并发布`);

  // 4. 解析分类和标签
  const categoryId = await resolveCategoryId(client, args.category);
  const tagIds = await resolveTagIds(client, tagList);

  // 5. 提取 web_id（update/publish 端点可能需要，优先从已缓存的 cookie 中解析）
  const webId = await extractWebId(auth.cookieHeader);

  // 6. 解析话题（发布时务必选择话题）
  const themeIds = args.publish
    ? await resolveThemes(client, webId, tagList, args.category, args.themeIds)
    : (args.themeIds ? args.themeIds.split(",").map(t => t.trim()).filter(Boolean) : []);

  // 7. 构建请求
  const draftRequest = buildDraftRequest(args, content, categoryId, tagIds, summary, themeIds, args.draftId);

  // 8. Dry-run 模式
  if (args.dryRun) {
    console.log(`\n🔍 --dry-run 模式，跳过实际操作`);
    console.log(`   请求体: ${JSON.stringify(draftRequest, null, 2).slice(0, 600)}...`);
    return "(dry-run)";
  }

  // 9. 创建或更新草稿
  const isUpdate = !!args.draftId;
  const endpoint = isUpdate
    ? config.content.updateDraftEndpoint + (webId ? `?${apiQuery(webId)}` : "")
    : config.content.createDraftEndpoint;

  const actionLabel = isUpdate ? "更新草稿" : "创建草稿";
  console.log(`\n🚀 ${actionLabel}...`);

  const response = await client.post<CreateDraftData>(endpoint, draftRequest);

  const draftId = response.data?.id || response.data?.draft_id || args.draftId;
  if (!draftId) {
    throw new Error(
      `${actionLabel}失败：响应中未找到草稿 ID。响应: ${JSON.stringify(response)}`
    );
  }

  console.log(`✅ ${actionLabel}成功!`);
  console.log(`📝 草稿 ID: ${draftId}`);

  // 9. 自动发布
  if (args.publish) {
    const articleUrl = await publishDraft(client, draftId, webId, content, args, themeIds);
    process.stdout.write(articleUrl);
    return articleUrl;
  }

  // 仅草稿模式，输出编辑链接
  const editUrl = `https://juejin.cn/editor/drafts/${draftId}`;
  console.log(`🔗 编辑链接: ${editUrl}`);
  process.stdout.write(editUrl);
  return editUrl;
}

// ============ CLI 入口 ============

(async () => {
  const args = parseArgs();

  try {
    await main(args);
    process.exit(0);
  } catch (err: any) {
    console.error(`\n❌ 发布失败: ${err.message}`);
    console.error("");
    console.error("故障排查:");
    console.error("  1. 检查网络连接");
    console.error("  2. 使用 --force-refresh 重新登录");
    console.error("  3. 检查标签名和分类名是否正确");
    console.error("  4. 使用 --dry-run 验证参数");
    process.exit(1);
  }
})();
