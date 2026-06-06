# 掘金（Juejin）平台操作指南

## 平台画像

| 维度 | 特征 |
|------|------|
| 读者 | 初/中级前端工程师为主，也有后端、移动端、AI 方向 |
| 偏好 | 技术干货、实战经验、源码分析、面试题解 |
| 编辑器 | 富文本编辑器，**原生支持 Markdown**，有 Markdown 编辑模式 |
| 发布方式 | REST API（Cookie 认证）+ 浏览器扫码登录（降级兜底） |

## 内容适配规范

### 标题

保持原标题，可微调为技术干货风。允许的前缀：
- "一文搞懂…"、"深入理解…"、"手把手…"、"实战：…"
- "详解…"、"从零搭建…"、"XXX 原理剖析"

**禁止**：
- 标题党："震惊！""全网最全""99% 的人不知道"
- 过度承诺："看完就精通""三天学会"
- 与实际内容不符的标题

### 开头

**必须加摘要**，3-5 行，结构：
1. 一句话点出痛点/困惑
2. 一句话说明本文解决什么问题
3. 一句话说明看完能收获什么

```markdown
✅ 好：
> 前端工程化概念繁多——Webpack、Vite、esbuild、Turbopack、Rspack……
> 到底怎么选？它们之间是什么关系？本文从历史演进角度，梳理前端工程化
> 的完整脉络，帮你建立自己的技术选型框架。

❌ 差：
> 前端工程化很重要，本文介绍前端工程化相关内容。
```

### 正文格式

- **Markdown**，无需转换
- 代码块带语言标注
- 图片使用原始 URL（掘金会自动转存）
- 二级标题 `##` 以下（一级标题留给文章标题）

### 结尾

必须添加引导互动的话术：

```markdown
> 如果本文对你有帮助，欢迎点赞收藏～
> 有不同意见欢迎在评论区交流讨论。
```

可选的"下篇预告"：
```markdown
> 📌 下篇预告：《前端性能监控体系搭建实战》，敬请期待。
```

### 分类选择

从以下掘金分类中选一个最匹配的：

| 分类 | 适用内容 |
|------|---------|
| 前端 | HTML/CSS/JS/框架/工程化/性能 |
| 后端 | 服务端语言/数据库/架构/微服务 |
| Android | Android 开发 |
| iOS | iOS 开发 |
| 人工智能 | ML/DL/LLM/AI 应用 |
| 开发工具 | IDE/调试/效率工具/工作流 |
| 代码人生 | 职业发展/面试/团队管理/技术文化 |
| 阅读 | 书评/论文解读/技术翻译 |

### 标签

- 从 metadata.tags 中选 **最多 2 个**（掘金 API 硬限制）
- 优先选掘金已有标签（通过 `POST /tag_api/v1/query_tag_list` 搜索确认）
- 英文专有名词（如"Transformer""Prompt"）可能未被掘金标签库收录，尽量用中文通用标签
- 标签搜索不阻塞发布——未找到的标签会被跳过并给出警告

## API 驱动发布

通过掘金 REST API 创建草稿，不再依赖浏览器 DOM 操作。

### API 端点

| 端点 | 方法 | 用途 |
|------|------|------|
| `https://api.juejin.cn/user_api/v1/user/get` | GET | 检查登录状态（200=已登录） |
| `https://api.juejin.cn/user_api/v1/sys/token` | HEAD | 获取 CSRF Token（响应头 `x-ware-csrf-token`） |
| `https://api.juejin.cn/content_api/v1/article_draft/create` | POST | 创建草稿 |
| `https://api.juejin.cn/content_api/v1/article_draft/update?aid=2608&uuid={web_id}` | POST | 更新草稿 |
| `https://api.juejin.cn/content_api/v1/article/publish?aid=2608&uuid={web_id}` | POST | 发布草稿（body: `{draft_id, sync_to_org, column_ids, theme_ids, origin_word_count}`）。query 参数可选 |
| `https://api.juejin.cn/tag_api/v1/query_category_briefs` | GET | 获取分类列表 |
| `https://api.juejin.cn/tag_api/v1/query_tag_list` | POST | 搜索标签（body: `{"key_word": "xxx"}`，响应中标签数据在 `tag` 嵌套对象中） |
| `https://api.juejin.cn/tag_api/v1/theme/list_by_hot?aid=2608&uuid={web_id}` | POST | 热门话题列表（body: `{keyword, cursor, limit, theme_type: 1}`，响应中话题数据在 `theme` 嵌套对象中） |
| `https://api.juejin.cn/content_api/v1/column/author_center_list?aid=2608&uuid={web_id}&spider=0` | POST | 查询用户专栏列表 |
| `https://api.juejin.cn/content_api/v1/column/publish?aid=2608&uuid={web_id}&spider=0` | POST | 创建专栏（需审核） |

### 请求头要求

所有 API 请求需要：
- `Cookie: <从浏览器 Profile 提取的 Cookie>`
- `Origin: https://juejin.cn`
- `Referer: https://juejin.cn/`
- `Content-Type: application/json`（POST 时）

CSRF Token 获取时额外需要：
- `x-secsdk-csrf-request: 1`
- `x-secsdk-csrf-version: 1.2.10`

响应头 `x-ware-csrf-token` 格式：`0,{token},86370000,success,{session_id}`

后续请求使用：
- `x-secsdk-csrf-token: {token}`

### 创建草稿请求体

```json
{
  "category_id": "6809637767543259144",
  "tag_ids": ["6809640407484334093", "6809640819768164366"],
  "title": "文章标题",
  "brief_content": "文章摘要（可选，列表页展示）",
  "mark_content": "# Markdown 正文...",
  "edit_type": 10
}
```

### CLI 使用

```bash
# 创建草稿并发布（推荐）
npx tsx scripts/juejin/publish.ts \
  --title "文章标题" \
  --file /tmp/content.md \
  --category "前端" \
  --tags "React,TypeScript" \
  --publish

# 仅创建草稿
# ...同上，去掉 --publish

# 更新已有草稿并重新发布
npx tsx scripts/juejin/publish.ts \
  --draft-id "7647833609148399616" \
  --title "更新后的标题" \
  --file /tmp/content.md \
  --category "前端" \
  --tags "React,TypeScript" \
  --publish
```

可选参数：`--summary`（自定义摘要，≥50字）、`--cover`（封面图 URL）、`--column-id`（专栏 ID）、`--theme-ids`（话题 ID，不指定则自动匹配）、`--force-refresh`（强制重新登录）、`--dry-run`（仅验证）。

> ⚠️ **发布时必选话题**：`--publish` 模式下会从热门话题中自动匹配（按标签→分类→最热话题的优先级），也可通过 `--theme-ids` 手动指定。

## 手动发布步骤

当没有浏览器自动化工具时，按以下流程引导用户：

1. 打开编辑器：
   ```bash
   open "https://juejin.cn/editor/drafts/new"
   ```

2. 展示待填入内容：
   ```
   📋 请按以下顺序操作：

   ① 标题（复制到标题栏）：
      一文搞懂前端工程化：从模块化到单体治理

   ② 正文（复制到编辑器，支持 Markdown）：
      （展示适配后的完整正文）

   ③ 分类：前端

   ④ 标签：前端, 工程化, Webpack, Vite

   ⑤ 点击「发布」按钮
   ```

3. 等待用户反馈链接：
   ```
   发布成功后，请把文章链接发给我（格式：https://juejin.cn/post/xxxxx）
   ```

## 编辑已有文章

当文章已在掘金发布过（metadata 中 `platforms.juejin.url` 有值），用户要求更新内容时：

### 编辑入口

```
URL: https://juejin.cn/post/<article-id>/edit
```

从已有 URL 中提取 article-id（如 `https://juejin.cn/post/7123456789abcdef` → `7123456789abcdef`），拼接编辑页 URL。

### 操作步骤

1. 导航到编辑页 `https://juejin.cn/post/<article-id>/edit`
2. 标题和正文可直接修改，支持 Markdown
3. 分类和标签通常已保留，无需重选（除非用户要求修改）
4. 点击「更新」或「发布」按钮（按钮文本可能是"更新"而非"发布"）
5. 更新后 URL **不变**（仍是原来的 `/post/<article-id>`）

### 手动操作（无自动化时）

引导用户：
1. 打开已有文章页面 `<article-url>`
2. 点击文章页的「编辑」按钮
3. 按速查表修改对应字段（标题/正文/标签等）
4. 点击「更新」
5. 文章 URL 不变，无需重新反馈链接

> ⚠️ 如果用户想要的是"保留旧版、发布新版"（而非更新原文），应使用新建草稿路径 `/editor/drafts/new`，并在 Step 5 中覆盖 metadata 的旧 URL。

## 常见问题

| 问题 | 解决方案 |
|------|---------|
| Cookie 过期/未登录 | 脚本自动打开浏览器，扫码登录后按 Enter 继续 |
| 分类名找不到 | 检查分类名（前端/后端/Android/IOS/人工智能/开发工具/代码人生/阅读） |
| 标签搜索无结果 | 尝试更通用的标签名；英文专有名词可能未被掘金收录 |
| 标签超过 2 个报错 | 掘金 API 硬限制 2 个标签，精简至最相关的 2 个 |
| 草稿创建失败 | 使用 `--dry-run` 验证参数；检查网络是否能访问 `api.juejin.cn` |
| 更新草稿失败 | 确认 `--draft-id` 正确；已发布的文章可以用原草稿 ID 更新再发布 |
| 话题未匹配 | 不阻塞发布；使用 `--theme-ids` 手动指定话题 ID |
| 文章审核中 | 掘金新文章会进入审核队列，告知用户通常 1-2 小时内通过 |
| 封面图上传说失败 | 跳过封面，告知用户可在草稿编辑器中手动上传 |

## API 故障排查

API 驱动方式比 DOM 自动化稳定得多，大部分错误来自网络或参数问题。

### 认证流程

```
缓存 auth/{platform}.json → 验证有效性 → 过期? → 浏览器 Profile Cookie → 验证有效性 → 过期? → 打开浏览器扫码
```

### 常见错误及处理

| 错误 | 原因 | 处理 |
|------|------|------|
| `未获取到 CSRF Token` | Cookie 无效或请求头缺失 | 使用 `--force-refresh` 重新登录 |
| `API 错误 [401]` | 认证过期未自动刷新 | 使用 `--force-refresh` 重新登录 |
| `未找到分类 "XXX"` | 分类名不在支持列表中 | 检查分类名或查看脚本输出的可用分类 |
| `至少需要一个有效的标签` | 所有标签搜索无结果 | 尝试更通用的标签名 |
| `请求超时` | 网络不通或 `api.juejin.cn` 不可达 | 检查网络，重试 |

### 架构参考

实现参考了 [Wechatsync](https://github.com/wechatsync/Wechatsync) 的 API 驱动方式（Chrome Extension → 认证 HTTP 客户端 → 平台 REST API）。

`scripts/juejin/config.ts` 中定义了所有掘金 API 端点和默认设置。如需调整 API 行为，修改该文件。
