/**
 * 掘金 API 请求/响应类型
 *
 * 所有接口返回统一格式: { err_no: 0, err_msg: "success", data: ... }
 */

import type { ApiResponse } from "../lib/types.js";

// ============ 草稿创建/更新 ============

/** 创建/更新草稿请求体 */
export interface DraftRequest {
  /** 草稿 ID（更新时必需，创建时留空） */
  id?: string;
  /** 分类 ID */
  category_id: string;
  /** 标签 ID 列表 */
  tag_ids: string[];
  /** 文章标题 */
  title: string;
  /** 摘要（列表页展示的短描述） */
  brief_content: string;
  /** Markdown 正文 */
  mark_content: string;
  /** 编辑类型：10 = 新建文章 */
  edit_type: 10;
  /** 原文链接 */
  link_url?: string;
  /** 封面图 URL */
  cover_image?: string;
  /** 是否为 GFW 内容 */
  is_gfw?: number;
  /** 是否为英文 */
  is_english?: number;
  /** 是否为原创（1=原创） */
  is_original?: number;
  /** HTML 内容（已弃用，留空字符串） */
  html_content?: string;
  /** 主题 ID 列表 */
  theme_ids?: string[];
  /** 图片列表 */
  pics?: string[];
}

/** 创建草稿响应 data */
export interface CreateDraftData {
  /** 草稿 ID */
  id: string;
  /** 草稿 ID 的另一种命名（掘金某些版本） */
  draft_id?: string;
}

export type CreateDraftResponse = ApiResponse<CreateDraftData>;

// ============ 发布 ============

/** 发布草稿请求体 */
export interface PublishRequest {
  /** 草稿 ID */
  draft_id: string;
  /** 是否同步到组织 */
  sync_to_org?: boolean;
  /** 专栏 ID 列表 */
  column_ids?: string[];
  /** 主题 ID 列表 */
  theme_ids?: string[];
  /** 加密字数（防篡改） */
  encrypted_word_count?: number;
  /** 原始字数 */
  origin_word_count?: number;
}

/** 发布响应 data */
export interface PublishData {
  /** 文章 ID */
  article_id?: string;
  /** 文章 slug */
  article_slug?: string;
}

export type PublishResponse = ApiResponse<PublishData>;

// ============ 专栏 ============

/** 专栏项 */
export interface ColumnItem {
  /** 专栏 ID */
  column_id: string;
  /** 专栏名称 */
  title: string;
  /** 专栏描述 */
  content?: string;
  /** 专栏封面 */
  cover?: string;
  /** 审核状态: 0=审核中, 1=通过, 2=未通过 */
  audit_status?: number;
  /** 文章数 */
  post_count?: number;
  /** 订阅数 */
  subscribe_count?: number;
}

/** 查询专栏列表请求 */
export interface ColumnListRequest {
  audit_status?: number | null;
  page_no: number;
  page_size: number;
  keyword: string;
}

export type ColumnListResponse = ApiResponse<ColumnItem[]>;

/** 创建专栏请求 */
export interface ColumnCreateRequest {
  title: string;
  content: string;
  cover: string;
  column_id: string; // "0" = 新建
}

export type ColumnCreateResponse = ApiResponse<{ column_id: string }>;

// ============ 话题 ============

/** 话题请求（POST /tag_api/v1/theme/list_by_hot） */
export interface ThemeHotRequest {
  /** 搜索关键词 */
  keyword: string;
  /** 分页游标，"0" 起始 */
  cursor: string;
  /** 每页数量 */
  limit: number;
  /** 话题类型：1 = 热门 */
  theme_type: 1;
}

/** 话题原始项（数据嵌套在 theme 字段中） */
export interface ThemeResultItem {
  theme: {
    theme_id: string;
    name: string;
    /** 话题描述 */
    brief?: string;
    /** 热度值 */
    hot?: number;
    /** 封面图 */
    cover?: string;
    /** 话题类型：1=热门 */
    theme_type?: number;
    /** 参与用户数 */
    user_cnt?: number;
  };
}

export type ThemeHotResponse = ApiResponse<ThemeResultItem[]>;

// ============ 用户信息 ============

/** 用户信息（GET /user/get 返回） */
export interface UserInfo {
  user_id: string;
  user_name: string;
  /** 掘金号（短 ID） */
  juejin_id?: string;
  /** 头像 URL */
  avatar_large?: string;
  /** 小头像 URL */
  avatar_small?: string;
  /** 简介 */
  description?: string;
  /** 关注数 */
  followed_count?: number;
  /** 粉丝数 */
  follower_count?: number;
  /** 掘力值 */
  power?: number;
}

export type UserGetResponse = ApiResponse<UserInfo>;

// ============ 分类 ============

/** 分类项 */
export interface CategoryItem {
  category_id: string;
  category_name: string;
  /** 分类 URL 标识 */
  category_url?: string;
}

export type CategoryListResponse = ApiResponse<CategoryItem[]>;

// ============ 标签 ============

/** 标签请求体（POST /tag_api/v1/query_tag_list） */
export interface TagSearchRequest {
  /** 搜索关键词（注意：下划线分隔的 key_word，不是 keyword） */
  key_word: string;
}

/** API 返回的标签原始项（数据嵌套在 tag 字段中） */
export interface TagResultItem {
  tag_id: string;
  tag: {
    tag_id: string;
    tag_name: string;
    /** 标签颜色 */
    color?: string;
    /** 标签图标 */
    icon?: string;
    /** 文章数 */
    post_article_count?: number;
    /** 关注用户数 */
    concern_user_count?: number;
  };
}

/** 标签项（扁平化后） */
export interface TagItem {
  tag_id: string;
  tag_name: string;
  /** 标签关注数 */
  concern_count?: number;
  /** 标签文章数 */
  post_article_count?: number;
}

export type TagListResponse = ApiResponse<TagResultItem[]>;

// ============ 草稿列表（辅助） ============

/** 草稿摘要 */
export interface DraftItem {
  /** 草稿 ID */
  id: string;
  /** 文章标题 */
  title?: string;
  /** 摘要 */
  brief_content?: string;
  /** 分类名 */
  category_name?: string;
  /** 创建时间 */
  ctime?: number;
  /** 修改时间 */
  mtime?: number;
  /** 状态 */
  status?: number;
}

export type DraftListResponse = ApiResponse<DraftItem[]>;
