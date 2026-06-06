# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with this repository.

## 项目概述

`cross-publish` 是一个 **Claude Code Skill**——用户在对话中输入 `/cross-publish`，即可将 MDX 格式文章分发到掘金、知乎、简书等中文技术社区。

**这是纯 skill 项目，不是 npm 包。SKILL.md 就是产品本身。**

## 项目结构

```
cross-publish/
├── SKILL.md                     # 核心：Skill 定义，Claude 的运行时指令
├── references/                  # 详细指南（skill 按需引用）
│   ├── juejin.md                #   掘金平台操作手册
│   └── mdx-format.md            #   MDX 格式规范
├── assets/                      # 模板文件
│   ├── article-template.mdx     #   文章模板
│   └── platforms-template.yml   #   平台配置模板
├── scripts/                     # 辅助脚本（skill 运行时调用）
│   ├── init.sh                  #   初始化运行时目录
│   ├── parse-mdx.py             #   解析 MDX metadata
│   ├── update-history.py        #   更新发布历史
│   └── explore-juejin.ts        #   Playwright 探索掘金编辑器
└── evals/                       # 评测用例（手工执行的验证场景）
    ├── baseline-1-happy-path.md
    ├── baseline-2-skip-review.md
    ├── baseline-3-multi-platform.md
    └── verify-2-small-change.md
```

## Skill 工作原理

SKILL.md 是 Claude Code 的运行时指令集。当用户触发 `/cross-publish` 时，Claude 按照 SKILL.md 中的五步工作流执行：

```
Prepare → Adapt → Review → Publish → Writeback
```

每一步都写在 SKILL.md 里——Claude 用自然语言理解并执行，无需编译好的代码。

## 工作方式

- **修改 skill 行为** → 编辑 `SKILL.md`
- **添加新平台** → 在 `references/` 创建 `<platform>.md`，在 SKILL.md 的适配表和扩展指南中注册
- **调整平台操作细节** → 编辑 `references/<platform>.md`
- **验证 skill 效果** → 按 `evals/` 中的场景手动测试

## Skill 规范合规

`SKILL.md` 必须符合 [Agent Skills 规范](https://agentskills.io/specification)（skills.sh）。关键约束：

- **`name`**：必填，最长 64 字符，仅小写字母/数字/连字符，不能以 `-` 开头或结尾，不能有连续 `--`，必须与父目录名一致
- **`description`**：必填，最长 1024 字符，需同时说明功能和使用时机，包含触发关键词
- **`license`**：推荐填写 SPDX 标识符
- **`compatibility`**：可选，最长 500 字符
- **`metadata`**：可选，仅 key-value 键值对，不支持数组
- **正文**：建议使用祈使句式，控制在 500 行以内，详细参考资料移至 `references/`

## 发布到 skills.sh

项目推送到 GitHub 公开仓库后，用户可通过 `npx skills add` 安装。无需构建——SKILL.md + references/ + scripts/ 就是完整产品。
