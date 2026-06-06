#!/usr/bin/env python3
"""
更新发布历史记录。

用法:
    # 添加一条发布记录
    python update-history.py \
      --slug "frontend-engineering" \
      --title "浅析前端工程化" \
      --platform juejin \
      --status success \
      --url "https://juejin.cn/post/123456"

    # 查看发布历史
    python update-history.py --show

    # 查看指定文章的发布状态
    python update-history.py --show --slug "frontend-engineering"

输出（添加记录）:
    {"status": "ok", "action": "added", "slug": "...", "platform": "juejin"}

输出（查看）:
    JSON 格式的历史记录列表

退出码:
    0 - 成功
    1 - 参数错误
    2 - 历史文件不存在或损坏
"""

import sys
import json
import os
import argparse
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, List, Dict, Any


HISTORY_FILE = os.path.expanduser("~/.cross-publish/state/publish-history.json")

# 北京时间
CST = timezone(timedelta(hours=8))


def load_history() -> dict:
    """加载发布历史。如果文件不存在或损坏，返回空结构。"""
    path = Path(HISTORY_FILE)
    if not path.exists():
        return {"version": "1", "records": []}

    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        print(
            json.dumps({"error": f"{HISTORY_FILE} 格式错误，无法解析"}),
            file=sys.stderr,
        )
        sys.exit(2)


def save_history(history: dict):
    """保存发布历史。"""
    path = Path(HISTORY_FILE)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(history, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def add_record(
    slug: str,
    title: str,
    platform: str,
    status: str,
    url: str,
) -> dict:
    """添加或更新一条发布记录。"""
    history = load_history()

    # 查找已有记录
    existing = None
    for record in history["records"]:
        if record["slug"] == slug:
            existing = record
            break

    now = datetime.now(CST).isoformat()

    if existing:
        # 更新已有记录
        existing["platforms"][platform] = {
            "status": status,
            "url": url,
            "published_at": now,
        }
        existing["updated_at"] = now
        action = "updated"
    else:
        # 新建记录
        record = {
            "slug": slug,
            "title": title,
            "published_at": now,
            "platforms": {
                platform: {
                    "status": status,
                    "url": url,
                    "published_at": now,
                }
            },
        }
        history["records"].append(record)
        action = "added"

    save_history(history)

    return {"status": "ok", "action": action, "slug": slug, "platform": platform, "url": url}


def show_history(slug: Optional[str] = None) -> List[Dict[str, Any]]:
    """查看发布历史。可筛选 slug。"""
    history = load_history()

    if slug:
        records = [r for r in history["records"] if r["slug"] == slug]
    else:
        records = history["records"]

    return records


def main():
    parser = argparse.ArgumentParser(description="cross-publish 发布历史管理")
    parser.add_argument("--slug", help="文章 slug")
    parser.add_argument("--title", help="文章标题")
    parser.add_argument("--platform", help="平台名称（juejin/zhihu/jianshu/csdn/segmentfault）")
    parser.add_argument("--status", choices=["success", "failed", "skipped"], help="发布状态")
    parser.add_argument("--url", help="文章链接")
    parser.add_argument("--show", action="store_true", help="查看发布历史")

    args = parser.parse_args()

    if args.show:
        records = show_history(args.slug)
        print(json.dumps(records, ensure_ascii=False, indent=2))
        return

    # 添加记录模式
    if not all([args.slug, args.title, args.platform, args.status, args.url]):
        print("错误: --slug, --title, --platform, --status, --url 均为必填项", file=sys.stderr)
        sys.exit(1)

    result = add_record(
        slug=args.slug,
        title=args.title,
        platform=args.platform,
        status=args.status,
        url=args.url,
    )
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
