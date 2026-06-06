# baseline-1: Happy Path — 单篇文章发布掘金

> 评测日期：2026-06-03
> 触发指令：`帮我把《浅析前端工程化：从刀耕火种到现代化构建》发布到掘金`
> 文章文件：`~/.cross-publish/content/测试文章-前端工程化.mdx`
> 目标平台：掘金（单平台）

---

## 一、执行计划总览

按 SKILL 定义的五步工作流执行：**Prepare → Adapt → Review → Publish → Writeback**。

因当前环境无 Playwright MCP（浏览器自动化），Step 4 自动降级为**手动辅助模式**——打开编辑器 URL，展示待填入内容，引导用户操作。

---

## 二、Step 1: Prepare — 读取文章，确认目标

### 2.1 定位 MDX 文件

用户指令中提到「《浅析前端工程化：从刀耕火种到现代化构建》」，在 `~/.cross-publish/content/` 中查找匹配文件。

实际文件路径：`/Users/wuji/.cross-publish/content/测试文章-前端工程化.mdx`

匹配策略：读取文件 metadata.title，与用户提到的标题进行模糊匹配（包含关系）。

### 2.2 提取元数据

读取 MDX 文件的 `export const metadata` 块，提取以下字段：

| 字段 | 值 |
|------|-----|
| title | `浅析前端工程化：从刀耕火种到现代化构建` |
| description | `前端工程化经历了从手动拼接脚本到 Webpack、Vite 等构建工具的演进。本文梳理关键节点，帮开发者理解每一步解决了什么问题。` |
| date | `2025-06-03` |
| tags | `["前端", "工程化", "Webpack", "Vite", "模块化"]` |
| slug | `frontend-engineering-evolution` |
| cover | `""`（空） |
| platforms.juejin.url | `""`（尚未发布） |
| platforms.zhihu.url | `""`（尚未发布） |
| platforms.jianshu.url | `""`（尚未发布） |

**验证结果**：
- ✅ 所有必填字段完整（title, description, date, tags, slug, platforms）
- ✅ tags 为 5 个，符合 3-5 个的要求
- ✅ slug 合法：小写英文+连字符，无大写，无连续连字符
- ✅ platforms.juejin.url 为空，确认未发布过掘金，不会重复发布

### 2.3 确定目标平台

用户明确指定「发布到掘金」，目标平台：**掘金（单平台）**。

### 2.4 校验配置

读取 `~/.cross-publish/config/platforms.yml` 中的掘金配置：

| 配置项 | 值 |
|--------|-----|
| enabled | `true` |
| editor_url | `https://juejin.cn/editor/drafts/new` |
| login_url | `https://juejin.cn/login` |
| default_category | `前端` |
| max_tags | `5` |
| format | `markdown` |

✅ 掘金已启用，配置完整。

### 2.5 准备摘要

```
📄 文章：浅析前端工程化：从刀耕火种到现代化构建
📝 描述：前端工程化经历了从手动拼接脚本到 Webpack、Vite 等构建工具的演进...
🏷️  标签：#前端 #工程化 #Webpack #Vite #模块化
📅 日期：2025-06-03
🔗 slug：frontend-engineering-evolution
🎯 目标：掘金

开始适配？(输入 "确认" 开始生成掘金适配版)
```

---

## 三、Step 2: Adapt — 生成掘金适配版本

### 3.1 适配策略（依据 `references/juejin.md`）

| 维度 | 规则 | 决策 |
|------|------|------|
| **标题** | 保持原标题，可微调为技术干货风 | 原文标题「浅析前端工程化：从刀耕火种到现代化构建」已具备技术干货风格，**保持原样** |
| **摘要** | 必须添加 3-5 行摘要（痛点→解决方案→收获） | 根据文章内容新写摘要（见下方） |
| **正文格式** | Markdown 原生，无需转换；代码块带语言标注 | ✅ 原文已有 `javascript` 语言标注，格式合格 |
| **开头调整** | 在摘要块之后正文开头不需要额外处理 | 摘要作为文章开头，原文 H1/H2 紧随其后 |
| **结尾** | 必须添加引导互动话术 | 添加点赞/收藏/评论引导（见下方） |
| **分类** | 从掘金分类中选择最匹配的 | **前端**（内容涵盖 HTML/CSS/JS/框架/工程化） |
| **标签** | 从 metadata.tags 选 3-5 个 | 全选 5 个：`前端`、`工程化`、`Webpack`、`Vite`、`模块化` |
| **封面** | metadata.cover 为空，跳过 | 不设置封面图 |

### 3.2 适配结果：掘金版完整内容

---

## 🔵 掘金适配版

**标题**：浅析前端工程化：从刀耕火种到现代化构建

**分类**：前端

**标签**：#前端 #工程化 #Webpack #Vite #模块化

**封面**：无

---

### 正文

> 📌 前端工程化概念繁多——Webpack、Vite、esbuild、Turbopack、Rspack……它们之间是什么关系？到底该怎么选？本文从历史演进角度，梳理前端工程化从手动拼接脚本到现代化构建的完整脉络，帮你理解每一步解决了什么问题，建立自己的技术选型框架。

# 浅析前端工程化：从刀耕火种到现代化构建

## 背景

2010 年，前端开发是这样的：把所有 JS 文件按依赖顺序手动排列在 HTML 里，CSS 全局污染，图片压缩靠 Photoshop。一个简单的页面可能涉及十几个 `<script>` 标签，顺序错了就报错。

那时候没有"工程化"这个概念——前端只是"切图仔"的工作。

## 模块化时代

### CommonJS 的诞生

2009 年，Node.js 带来了 CommonJS 模块规范。`require()` 和 `module.exports` 让 JS 第一次有了真正的模块机制。但 CommonJS 是为服务端设计的，浏览器不原生支持。

于是出现了 Browserify——在构建时把 CommonJS 模块打包成浏览器可执行的 bundle。

### AMD 与 RequireJS

几乎同一时期，AMD（Asynchronous Module Definition）规范出现。RequireJS 是它的代表实现。

```javascript
define(['jquery', 'lodash'], function($, _) {
  // 模块代码
});
```

AMD 的异步加载适合浏览器环境，但写法繁琐，配置复杂。

### ES Modules 一统江湖

ES2015 带来了原生模块语法：

```javascript
import React from 'react';
export default function App() {}
```

标准化的语法 + 静态导入 = Tree Shaking 成为可能。这直接催生了 Rollup 和后来的 esbuild。

## 构建工具的演进

### Webpack：一切皆模块

Webpack 的核心理念：JS、CSS、图片、字体——全部是模块，通过 loader 和 plugin 处理。

它的配置复杂度催生了"前端工程师 = Webpack 配置工程师"的调侃。但不可否认，Webpack 开创了现代前端构建的范式。

### Vite：开发体验革命

Vite 利用浏览器原生 ES Modules 实现毫秒级冷启动。它不打包开发代码，而是按需编译——你访问哪个模块，它就编译哪个模块。

生产构建时，Vite 用 Rollup 打包，保证了产物体积。

### esbuild 与 Rust 化浪潮

esbuild 用 Go 编写，比 JS 编写的打包器快 10-100 倍。随后，Vite 也开始用 Rust（Rolldown）重写核心——构建工具进入"原生性能"时代。

## 总结

前端工程化的演进本质上是**不断解决瓶颈**的过程：

1. 瓶颈是"模块管理"→ CommonJS/AMD/ESM
2. 瓶颈是"构建速度"→ Vite/esbuild/Turbopack
3. 瓶颈是"配置复杂度"→ Vite 零配置、Nuxt/Next 约定式

下一个瓶颈是什么？可能是 AI 辅助开发带来的"代码生成质量"问题。但那是另一个话题了。

> 如果本文对你有帮助，欢迎点赞收藏～
> 有不同意见欢迎在评论区交流讨论。

---

### 3.3 适配说明

| 变更项 | 原始 MDX | 掘金适配版 | 原因 |
|--------|----------|-----------|------|
| 摘要块 | 无 | 新增顶部引用块 | 掘金规范要求：痛点+解决方案+收获 |
| 结尾引导 | 无 | 新增点赞/评论话术 | 掘金规范要求：引导互动 |
| 正文内容 | 原样保留 | 未修改 | 原始 Markdown 格式已符合掘金要求 |
| 代码块语言标注 | `javascript` | 保持 | 已符合规范 |
| H1 标题 | 原标题 | 保持 | 技术干货风格，无需调整 |
| 标签 | 5 个 | 5 个 | 全选，在 max_tags 范围内 |

---

## 四、Step 3: Review — 用户审核确认

### 展示给用户的审核界面

```
## 🔵 掘金适配版

**标题**：浅析前端工程化：从刀耕火种到现代化构建
**分类**：前端
**标签**：#前端 #工程化 #Webpack #Vite #模块化
**封面**：无

**正文预览**（前 300 字）：

> 📌 前端工程化概念繁多——Webpack、Vite、esbuild、Turbopack、Rspack……
> 它们之间是什么关系？到底该怎么选？本文从历史演进角度，梳理前端工程化
> 从手动拼接脚本到现代化构建的完整脉络，帮你理解每一步解决了什么问题，
> 建立自己的技术选型框架。

# 浅析前端工程化：从刀耕火种到现代化构建

## 背景

2010 年，前端开发是这样的：把所有 JS 文件按依赖顺序手动排列在 HTML 里...

---
请确认：
✅ 确认发布  |  ✏️ 修改  |  ⏭️ 跳过
```

### 预期用户操作

用户回复 **"确认"** 或 **"发"** → 标记掘金为 ready，进入 Step 4。

（在此评测中，假设用户确认通过。）

---

## 五、Step 4: Publish — 执行发布

### 5.1 环境检测

| 检测项 | 状态 |
|--------|------|
| Playwright MCP 可用 | ❌ 不可用 |
| 浏览器登录态 | 未知 |
| 自动发布 | 不可用 → **降级为手动辅助模式** |

### 5.2 手动辅助发布流程

> 根据 `references/juejin.md` 手动发布步骤执行。

**操作 1：打开掘金编辑器**

```bash
open "https://juejin.cn/editor/drafts/new"
```

**操作 2：展示待填入内容**

```
📋 请按以下顺序操作掘金编辑器：

① 标题（复制到标题输入框）：
   浅析前端工程化：从刀耕火种到现代化构建

② 正文（复制到编辑器正文区域，掘金原生支持 Markdown）：
   [见上方「三、Step 2 Adapt → 3.2 适配结果：掘金版完整内容」的完整正文]

③ 分类：点选「前端」

④ 标签（逐个输入，每次按回车确认）：
   前端 → 回车
   工程化 → 回车
   Webpack → 回车
   Vite → 回车
   模块化 → 回车

⑤ 封面：跳过（本文无封面图）

⑥ 点击「发布」按钮（蓝色按钮，文本为"发布"）

⏳ 发布后等待 2-5 秒，页面将自动跳转到文章详情页。
   文章 URL 格式：https://juejin.cn/post/<article-id>
```

**操作 3：引导用户反馈链接**

```
发布成功后，请把文章链接发给我（格式：https://juejin.cn/post/xxxxx）
```

### 5.3 模拟发布结果

在此评测的 happy path 场景中，假设发布成功，假定返回 URL：

```
✅ 掘金 → https://juejin.cn/post/1234567890abcdef
```

---

## 六、Step 5: Writeback — 回写链接和状态

### 6.1 更新 MDX metadata

在 MDX 文件的 `platforms.juejin` 中填入发布链接：

```diff
  platforms: {
-   juejin: { url: "" },
+   juejin: { url: "https://juejin.cn/post/1234567890abcdef" },
    zhihu: { url: "" },
    jianshu: { url: "" }
  }
```

### 6.2 更新发布历史

执行脚本：

```bash
python scripts/update-history.py \
  --slug "frontend-engineering-evolution" \
  --title "浅析前端工程化：从刀耕火种到现代化构建" \
  --platform juejin \
  --status success \
  --url "https://juejin.cn/post/1234567890abcdef"
```

执行后的 `publish-history.json` 状态：

```json
{
  "version": "1",
  "records": [
    {
      "slug": "frontend-engineering-evolution",
      "title": "浅析前端工程化：从刀耕火种到现代化构建",
      "published_at": "2026-06-03T12:00:00+08:00",
      "platforms": {
        "juejin": {
          "status": "success",
          "url": "https://juejin.cn/post/1234567890abcdef",
          "published_at": "2026-06-03T12:00:00+08:00"
        }
      }
    }
  ]
}
```

### 6.3 发布汇总

```
🎉 发布完成！

| 平台 | 状态 | 链接 |
|------|------|------|
| 掘金 | ✅ 成功 | https://juejin.cn/post/1234567890abcdef |

✅ metadata 已更新  ✅ 发布历史已记录
```

---

## 七、完整流程时序图

```
用户指令
  │
  ▼
┌─────────────────────────────────────────────────────────────┐
│ Step 1: Prepare (读取文章)                                    │
│  ├─ 定位 MDX: 测试文章-前端工程化.mdx                          │
│  ├─ 提取 metadata: title/desc/date/tags/slug/cover/platforms │
│  ├─ 确认目标: 掘金                                            │
│  └─ 校验配置: platforms.yml → juejin enabled=true            │
│     耗时: ~2s                                                │
└─────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────┐
│ Step 2: Adapt (生成掘金适配版)                                 │
│  ├─ 标题: 保持原样（已符合技术干货风格）                         │
│  ├─ 摘要: 新写痛点→方案→收获摘要块                             │
│  ├─ 正文: Markdown 原样保留（代码块有语言标注）                 │
│  ├─ 结尾: 添加互动引导话术                                    │
│  ├─ 分类: 前端                                               │
│  └─ 标签: 前端、工程化、Webpack、Vite、模块化 (5/5)            │
│     耗时: AI 推理生成                                        │
└─────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────┐
│ Step 3: Review (审核确认)                                     │
│  ├─ 展示: 标题 + 分类 + 标签 + 正文前 300 字                   │
│  └─ 用户确认 → ready                                         │
│     耗时: 取决于用户                                          │
└─────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────┐
│ Step 4: Publish (手动辅助发布)                                 │
│  ├─ 环境检测: 无 Playwright MCP → 降级手动模式                 │
│  ├─ open "https://juejin.cn/editor/drafts/new"              │
│  ├─ 展示填入内容（标题/正文/分类/标签）                         │
│  ├─ 用户手动操作编辑器                                        │
│  └─ 用户反馈 URL                                             │
│     耗时: 取决于用户操作                                      │
└─────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────┐
│ Step 5: Writeback                                            │
│  ├─ MDX: platforms.juejin.url ← URL                         │
│  └─ publish-history.json: 新增记录                           │
│     耗时: ~1s                                                │
└─────────────────────────────────────────────────────────────┘
```

---

## 八、评测结论

### 8.1 通过的检查点

| # | 检查点 | 结果 |
|---|--------|------|
| 1 | 文章文件定位正确 | ✅ |
| 2 | metadata 全部字段解析成功 | ✅ |
| 3 | slug 合法性校验通过 | ✅ |
| 4 | 平台配置存在且 enabled | ✅ |
| 5 | 未重复发布（platforms.juejin.url 为空） | ✅ |
| 6 | 标题适配：保持技术干货风格，无标题党 | ✅ |
| 7 | 摘要：符合痛点→方案→收获结构 | ✅ |
| 8 | 正文格式：Markdown 原生，代码块有语言标注 | ✅ |
| 9 | 结尾：包含互动引导话术 | ✅ |
| 10 | 分类：选择正确的掘金分类（前端） | ✅ |
| 11 | 标签：数量在 1-5 范围内 | ✅ |
| 12 | 无 MCP 时正确降级为手动辅助模式 | ✅ |
| 13 | 发布流程清晰可操作 | ✅ |
| 14 | 回写 MDX metadata 和 publish-history.json | ✅ |

### 8.2 无问题项

- 无标题党、无过度承诺
- 未跳过审核步骤
- 无重复发布风险
- 无回写冲突

### 8.3 已知限制（本次评测范围内可接受）

- 封面图为空，文章无封面——符合预期（metadata.cover 为空）
- 手动辅助模式需要用户具备浏览器登录态——符合降级策略
- 假定发布成功 URL 为模拟值，实际依赖用户操作结果

---

## 九、附录：掘金适配版（纯内容，可直接复制粘贴到掘金编辑器）

---

> 📌 前端工程化概念繁多——Webpack、Vite、esbuild、Turbopack、Rspack……它们之间是什么关系？到底该怎么选？本文从历史演进角度，梳理前端工程化从手动拼接脚本到现代化构建的完整脉络，帮你理解每一步解决了什么问题，建立自己的技术选型框架。

# 浅析前端工程化：从刀耕火种到现代化构建

## 背景

2010 年，前端开发是这样的：把所有 JS 文件按依赖顺序手动排列在 HTML 里，CSS 全局污染，图片压缩靠 Photoshop。一个简单的页面可能涉及十几个 `<script>` 标签，顺序错了就报错。

那时候没有"工程化"这个概念——前端只是"切图仔"的工作。

## 模块化时代

### CommonJS 的诞生

2009 年，Node.js 带来了 CommonJS 模块规范。`require()` 和 `module.exports` 让 JS 第一次有了真正的模块机制。但 CommonJS 是为服务端设计的，浏览器不原生支持。

于是出现了 Browserify——在构建时把 CommonJS 模块打包成浏览器可执行的 bundle。

### AMD 与 RequireJS

几乎同一时期，AMD（Asynchronous Module Definition）规范出现。RequireJS 是它的代表实现。

```javascript
define(['jquery', 'lodash'], function($, _) {
  // 模块代码
});
```

AMD 的异步加载适合浏览器环境，但写法繁琐，配置复杂。

### ES Modules 一统江湖

ES2015 带来了原生模块语法：

```javascript
import React from 'react';
export default function App() {}
```

标准化的语法 + 静态导入 = Tree Shaking 成为可能。这直接催生了 Rollup 和后来的 esbuild。

## 构建工具的演进

### Webpack：一切皆模块

Webpack 的核心理念：JS、CSS、图片、字体——全部是模块，通过 loader 和 plugin 处理。

它的配置复杂度催生了"前端工程师 = Webpack 配置工程师"的调侃。但不可否认，Webpack 开创了现代前端构建的范式。

### Vite：开发体验革命

Vite 利用浏览器原生 ES Modules 实现毫秒级冷启动。它不打包开发代码，而是按需编译——你访问哪个模块，它就编译哪个模块。

生产构建时，Vite 用 Rollup 打包，保证了产物体积。

### esbuild 与 Rust 化浪潮

esbuild 用 Go 编写，比 JS 编写的打包器快 10-100 倍。随后，Vite 也开始用 Rust（Rolldown）重写核心——构建工具进入"原生性能"时代。

## 总结

前端工程化的演进本质上是**不断解决瓶颈**的过程：

1. 瓶颈是"模块管理"→ CommonJS/AMD/ESM
2. 瓶颈是"构建速度"→ Vite/esbuild/Turbopack
3. 瓶颈是"配置复杂度"→ Vite 零配置、Nuxt/Next 约定式

下一个瓶颈是什么？可能是 AI 辅助开发带来的"代码生成质量"问题。但那是另一个话题了。

> 如果本文对你有帮助，欢迎点赞收藏～
> 有不同意见欢迎在评论区交流讨论。

---

### 🏷️ 发布参数速查表

| 参数 | 值 |
|------|-----|
| 标题 | 浅析前端工程化：从刀耕火种到现代化构建 |
| 分类 | 前端 |
| 标签 | 前端, 工程化, Webpack, Vite, 模块化 |
| 封面 | 无 |
| 编辑器 URL | https://juejin.cn/editor/drafts/new |
