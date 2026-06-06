/**
 * 掘金平台配置
 *
 * 包含掘金 API 的所有端点和默认设置。
 * 参考: Wechatsync juejin.ts adapter
 */

import type { PlatformConfig } from "../lib/types.js";

export const config: PlatformConfig = {
  id: "juejin",
  name: "掘金",

  // API 基础 URL
  baseUrl: "https://api.juejin.cn",

  // 默认请求头（所有掘金 API 请求都需要）
  defaultHeaders: {
    Origin: "https://juejin.cn",
    Referer: "https://juejin.cn/",
  },

  // 认证端点
  auth: {
    /** 检查登录状态 (GET) */
    checkEndpoint: "/user_api/v1/user/get",
    /** 获取 CSRF Token (HEAD)，token 在响应头 x-ware-csrf-token */
    csrfEndpoint: "/user_api/v1/sys/token",
    /** CSRF 版本号 */
    csrfVersion: "1.2.10",
  },

  // 内容操作端点
  content: {
    /** 创建草稿 (POST) */
    createDraftEndpoint: "/content_api/v1/article_draft/create",
    /** 更新草稿 (POST，需 query: ?aid=2608&uuid={web_id}) */
    updateDraftEndpoint: "/content_api/v1/article_draft/update",
    /** 发布草稿 (POST，需 query: ?aid=2608&uuid={web_id}) */
    publishEndpoint: "/content_api/v1/article/publish",
    /** 获取分类列表 (GET) */
    categoryEndpoint: "/tag_api/v1/query_category_briefs",
    /** 搜索标签 (POST，body: { key_word: "xxx" }) */
    tagSearchEndpoint: "/tag_api/v1/query_tag_list",
    /** 查询专栏列表 (POST，需 query: ?aid=2608&uuid={web_id}&spider=0) */
    columnListEndpoint: "/content_api/v1/column/author_center_list",
    /** 创建专栏 (POST，需 query: ?aid=2608&uuid={web_id}&spider=0，需审核) */
    columnCreateEndpoint: "/content_api/v1/column/publish",
    /** 热门话题列表 (POST，需 query: ?aid=2608&uuid={web_id}) */
    themeHotEndpoint: "/tag_api/v1/theme/list_by_hot",
  },

  /** 掘金应用 ID（API 查询参数常量） */
  appId: 2608,

  // 内容预处理
  preprocess: {
    /** 掘金编辑器原生支持 Markdown */
    outputFormat: "markdown",
  },
};
