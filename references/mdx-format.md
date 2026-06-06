# MDX 文件格式规范

## 概述

cross-publish 使用 MDX 格式存储文章。MDX = Markdown + JSX 元数据块，允许在 Markdown 文件中嵌入 `export const metadata` 声明，同时保持文件可直接用 Markdown 阅读器打开。

## 完整格式

```mdx
export const metadata = {
  title: "浅析前端工程化",
  description: "从模块化到单体治理，前端工程化的演进之路",
  date: "2025-01-15",
  tags: ["前端", "工程化", "Webpack", "Vite"],
  slug: "frontend-engineering-analysis",
  cover: "https://example.com/cover.png",
  platforms: {
    juejin: { url: "" },
    zhihu: { url: "" },
    jianshu: { url: "" }
  }
}

# 浅析前端工程化

正文内容（标准 Markdown）...

## 背景

...

### 模块化时代

...

## 总结

...
```

## 字段规范

### 必填字段

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| `title` | string | 文章标题，同时用于文件名建议 | `"浅析前端工程化"` |
| `description` | string | 100-200 字摘要，用于 SEO 和平台简介 | `"从模块化到单体治理..."` |
| `date` | string | 创作日期，YYYY-MM-DD 格式 | `"2025-01-15"` |
| `tags` | string[] | 3-5 个标签，第一个应为最核心的 | `["前端", "工程化"]` |
| `slug` | string | URL 友好标识，字母+数字+连字符 | `"frontend-engineering"` |
| `platforms` | object | 各平台发布状态，key 为平台名 | `{ juejin: { url: "" } }` |

### 可选字段

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| `cover` | string | 封面图 URL 或本地路径 | `"https://cdn.example.com/cover.png"` |
| `canonical_url` | string | 原文链接（首发链接） | `"https://myblog.com/posts/xxx"` |
| `updated` | string | 最后更新日期 | `"2025-06-03"` |

### platforms 字段结构

```typescript
interface PlatformEntry {
  url: string;        // 发布成功后填入的文章链接，空字符串表示未发布
  published_at?: string;  // ISO 8601 格式的发布时间
}
```

### slug 命名规则

- 仅允许小写字母、数字、连字符 `-`
- 不能以连字符开头或结尾
- 不能有连续连字符 `--`
- 建议 20-80 字符
- 建议基于标题翻译或拼音

```bash
✅ frontend-engineering-analysis
✅ qian-xi-qian-duan-gong-cheng-hua
❌ Frontend-Engineering     # 不能有大写
❌ -frontend-engineering    # 不能以 - 开头/结尾
❌ frontend--engineering    # 不能有连续 --
```

## 解析规则

### AI 手动解析（fallback）

在没有解析脚本时，直接从文件中提取 metadata：

1. 找到 `export const metadata = {` 行
2. 找到配对的 `}` 结束行（注意嵌套）
3. 取中间内容，按 JavaScript 对象字面量解析

```python
# 简化的提取逻辑
import re, json

content = open(filepath).read()
match = re.search(r"export const metadata = (\{.*?\n\})", content, re.DOTALL)
# 注意：这个简单正则在嵌套对象时可能失败
# 使用 scripts/parse-mdx.py 更可靠
```

### 使用解析脚本（推荐）

```bash
python scripts/parse-mdx.py ~/.cross-publish/content/浅析前端工程化.mdx
# 输出 JSON: {"title": "...", "description": "...", ...}
```

## 常见错误

| 错误 | 原因 | 修复 |
|------|------|------|
| metadata 后面没有空行 | MDX 要求 metadata 块后有空行 | 在 `}` 后加一个空行 |
| `platforms` 缺少平台 | 未预先声明要发布的平台 | 添加对应平台的 key |
| `slug` 含中文 | slug 只能 ASCII | 改为英文或拼音 |
| 日期格式错误 | 不是 YYYY-MM-DD | 修正为 `"2025-01-15"` 格式 |
| 标签太多/太少 | 标签应为 3-5 个 | 调整标签数量 |
