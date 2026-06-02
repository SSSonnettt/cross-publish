# Cross-Post：跨平台文章发布工具 设计方案

## 概述

`cross-post` 是一个通用 CLI 发布工具，支持将 MDX 格式的文章发布到掘金、知乎、简书等中文技术社区。通过 Claude Code Skill 集成，在 CLI 对话中完成「AI 写作 → 内容适配 → 一键发布」。

**完全独立项目**：不依赖、不回写任何外部博客站点。

## 核心理念

- **AI 优先**：写作和发布都在 CLI 对话中完成
- **完全独立**：文章、配置、状态全在 `cross-post` 仓库内管理，不碰外部文件
- **平台自适应**：有官方 API 走 API，无 API 走浏览器自动化
- **登录态零配置**：浏览器自动化模式下，已有登录态天然有效

## 项目结构

```
cross-post/
├── content/                    # 文章目录（MDX 文件）
│   ├── 浅析前端工程化.mdx
│   └── ...
├── config/
│   ├── platforms.yml           # 各平台差异化配置
│   └── auth.yml                # 认证信息（gitignore）
├── state/
│   └── publish-history.json    # 发布记录
├── src/
│   ├── index.ts                # 统一入口
│   ├── adapters/
│   │   ├── index.ts            # adapter 注册表
│   │   ├── types.ts            # 统一接口定义
│   │   ├── juejin.ts           # 掘金
│   │   ├── zhihu.ts            # 知乎
│   │   ├── jianshu.ts          # 简书
│   │   └── ...
│   └── format.ts               # MDX → 各平台格式转换
├── skill/
│   └── cross-publish.md        # Claude Code Skill 定义
└── package.json
```

## 文章格式

MDX 文件使用简单的 metadata 导出：

```mdx
export const metadata = {
  title: "浅析前端工程化",
  description: "模块化、组件化、规范化、自动化...",
  date: "2024-02-27",
  tags: ["前端工程化", "模块化"],
};

## 前言

文章正文...
```

这是 `cross-post` 自己的文章，不是外部引用的。写作时 AI 直接生成到 `content/` 目录。

## 平台差异化配置

各平台的特殊配置不写入 MDX，而是放在 `config/platforms.yml`：

```yaml
# config/platforms.yml
# 按文章 slug 配置，未配置的平台不发布

浅析前端工程化:
  juejin:
    title: "前端工程化四维拆解：从混乱到有序"
    category: "前端"
    coverImage: "https://r2.xxx.com/cover.png"
  zhihu:
    title: "一个前端项目的配置文件为什么越来越多？"
  jianshu: {}  # 空对象 = 全部用默认值

认识浏览器架构:
  juejin:
    category: "浏览器"
```

## 认证配置

```yaml
# config/auth.yml（gitignore 不提交）
# 有官方 API 的平台
csdn:
  accessToken: "xxx"
cnblogs:
  metaweblogUrl: "https://rpc.cnblogs.com/metaweblog/xxx"
  username: "xxx"
  password: "xxx"
wechat-mp:
  appId: "xxx"
  appSecret: "xxx"

# 浏览器自动化平台 → 无需配置，直接用浏览器登录态
```

## 发布状态管理

`state/publish-history.json` 记录所有发布历史：

```json
{
  "浅析前端工程化": {
    "lastPublishAt": "2026-06-03T10:30:00+08:00",
    "platforms": {
      "juejin": {
        "url": "https://juejin.cn/post/123456",
        "publishedAt": "2026-06-03T10:30:00+08:00",
        "status": "published"
      },
      "zhihu": {
        "publishedAt": "2026-06-03T10:30:15+08:00",
        "status": "failed"
      }
    }
  }
}
```

## 核心类型

```typescript
// 文章数据（MDX 解析后）
interface PostData {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  body: string;  // markdown 正文
}

// 平台配置
interface PlatformConfig {
  title?: string;
  category?: string;
  coverImage?: string;
  tags?: string[];
  [key: string]: unknown;
}

// 发布结果
interface PublishResult {
  platform: string;
  success: boolean;
  url?: string;
  error?: string;
  skipped?: boolean;
  skipReason?: string;
}

// Adapter 接口
interface PublishAdapter {
  name: string;
  publish(post: PostData, config: PlatformConfig, auth: AuthConfig): Promise<PublishResult>;
  checkAuth(auth: AuthConfig): Promise<boolean>;
}
```

## 平台接入策略

| 模式 | 平台 | 原理 | 认证 |
|------|------|------|------|
| 浏览器自动化 | 掘金、知乎、简书、SegmentFault | 打开浏览器 → 操作页面表单 → 发布 | 浏览器已有登录态 |
| 官方 API | CSDN、微信公众号、博客园 | 直接调 HTTP API | token 存 config/auth.yml |

## 发布流程

```
用户: "把《浅析前端工程化》发到掘金、知乎"

Step 1: 准备
  · 读取 content/ 下的 MDX 文件
  · 读取 config/platforms.yml 获取平台配置
  · 确认目标平台

Step 2: AI 内容适配
  · AI 为每个平台生成适配版本
  · 掘金 → 技术干货风，需摘要
  · 知乎 → 故事化引入，提问式标题

Step 3: 审核确认
  · 展示各平台适配后的内容预览
  · 用户可逐个修改或一键确认

Step 4: 执行发布
  · 检查登录态 → 未登录则引导用户登录
  · 并行发布（互不阻塞）

Step 5: 记录汇总
  · 更新 state/publish-history.json
  · 展示发布结果
```

## 实现路线图

### Phase 1：MVP（掘金单平台）

| 步骤 | 内容 |
|------|------|
| 1.1 | 初始化 TypeScript 项目结构 |
| 1.2 | adapter 接口 + 核心类型 |
| 1.3 | MDX → Markdown 格式转换 |
| 1.4 | 掘金 adapter（浏览器自动化） |
| 1.5 | platforms.yml 配置读取 |
| 1.6 | publish-history.json 状态管理 |
| 1.7 | Claude Code Skill 定义 |
| 1.8 | 端到端验证：写文章 → 发掘金 |

### Phase 2：扩展平台

知乎、简书、CSDN、SegmentFault、博客园 adapter

### Phase 3：体验完善

更新检测、错误重试、摘要报告

## 设计决策

| 维度 | 决策 |
|------|------|
| 项目边界 | 完全独立仓库，不修改外部文件 |
| 文章存储 | `content/` 目录，属于本项目自己的资源 |
| 平台配置 | `config/platforms.yml`，按文章 slug 组织 |
| 认证管理 | 浏览器登录态 + `config/auth.yml` |
| 发布状态 | `state/publish-history.json`，JSON 文件管理 |
| 与外部站点关系 | 零耦合，不依赖、不回写任何外部项目 |
