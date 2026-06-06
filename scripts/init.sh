#!/usr/bin/env bash
# cross-publish 初始化脚本
# 创建 ~/.cross-publish/ 目录结构并写入默认配置文件
set -euo pipefail

CROSS_PUBLISH_HOME="${HOME}/.cross-publish"
PLATFORMS_CONFIG="${CROSS_PUBLISH_HOME}/config/platforms.yml"
HISTORY_FILE="${CROSS_PUBLISH_HOME}/state/publish-history.json"

echo "🔧 初始化 cross-publish 运行时目录..."

# 创建目录结构
mkdir -p "${CROSS_PUBLISH_HOME}/content"
mkdir -p "${CROSS_PUBLISH_HOME}/config"
mkdir -p "${CROSS_PUBLISH_HOME}/state"

# 写入默认平台配置（如果不存在）
if [ ! -f "${PLATFORMS_CONFIG}" ]; then
  cat > "${PLATFORMS_CONFIG}" << 'YAML_EOF'
# cross-publish 平台配置
# enabled: true 的平台才会出现在"全部平台"选项中
platforms:
  juejin:
    name: 掘金
    enabled: true
    editor_url: https://juejin.cn/editor/drafts/new
    login_url: https://juejin.cn/login
    default_category: 前端
    format: markdown

  zhihu:
    name: 知乎
    enabled: false
    editor_url: https://zhuanlan.zhihu.com/write
    login_url: https://www.zhihu.com/signin
    format: html

  jianshu:
    name: 简书
    enabled: false
    editor_url: https://www.jianshu.com/writer
    login_url: https://www.jianshu.com/sign_in
    format: markdown
YAML_EOF
  echo "   ✅ 已创建 ${PLATFORMS_CONFIG}"
else
  echo "   ⏭️  ${PLATFORMS_CONFIG} 已存在，跳过"
fi

# 写入发布历史（如果不存在）
if [ ! -f "${HISTORY_FILE}" ]; then
  cat > "${HISTORY_FILE}" << 'JSON_EOF'
{
  "version": "1",
  "records": []
}
JSON_EOF
  echo "   ✅ 已创建 ${HISTORY_FILE}"
else
  echo "   ⏭️  ${HISTORY_FILE} 已存在，跳过"
fi

# 汇总
echo ""
echo "📂 cross-publish 运行时目录结构："
find "${CROSS_PUBLISH_HOME}" -type f -o -type d | sort | sed "s|${HOME}|~|"

echo ""
echo "✅ 初始化完成。现在可以把 MDX 文章放到 ~/.cross-publish/content/ 了。"
