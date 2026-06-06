#!/usr/bin/env python3
"""
解析 MDX 文件的 metadata 块，输出 JSON。

用法:
    python parse-mdx.py <filepath>
    python parse-mdx.py --dir ~/.cross-publish/content/  # 列出所有文章
    python parse-mdx.py --list ~/.cross-publish/content/  # 仅列出 slug+title

输出（单文件）:
    {"title": "...", "description": "...", "date": "...", "tags": [...], "slug": "...", "cover": "...", "platforms": {...}}

输出（--dir）:
    [{"file": "a.mdx", "title": "...", ...}, ...]

退出码:
    0 - 成功
    1 - 文件不存在
    2 - metadata 解析失败
    3 - 未知错误
"""

import sys
import json
import re
import os
from pathlib import Path
from typing import Optional


def extract_metadata_block(content: str) -> Optional[str]:
    """
    从 MDX 内容中提取 `export const metadata = {...}` 块。
    处理嵌套大括号，返回 {...} 的内容部分（不含外层大括号）。
    """
    # 找到起始位置
    start_match = re.search(r"export\s+const\s+metadata\s*=\s*\{", content)
    if not start_match:
        return None

    start_pos = start_match.end() - 1  # 指向开括号 {

    # 从开括号开始，数嵌套层数找闭合括号
    depth = 0
    in_string = False
    string_char = None
    i = start_pos

    while i < len(content):
        ch = content[i]

        if in_string:
            if ch == "\\":
                i += 2  # 跳过转义字符
                continue
            if ch == string_char:
                in_string = False
            i += 1
            continue

        if ch in ('"', "'", "`"):
            in_string = True
            string_char = ch
            i += 1
            continue

        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                # 找到闭合括号
                return content[start_pos + 1 : i]
        elif ch == "/" and i + 1 < len(content) and content[i + 1] == "/":
            # 跳过单行注释
            nl = content.find("\n", i)
            if nl == -1:
                break
            i = nl + 1
            continue
        elif ch == "/" and i + 1 < len(content) and content[i + 1] == "*":
            # 跳过多行注释
            end = content.find("*/", i + 2)
            if end == -1:
                break
            i = end + 2
            continue

        i += 1

    return None


def parse_metadata_value(raw: str) -> dict:
    """
    极为简化的 JS 对象字面量解析器。
    只处理 string, string[], object 三种类型，不执行任意代码。
    """
    # 策略：将 JS 对象字面量转为合法 JSON
    # 1. 处理 key 不带引号的情况：key: → "key":
    # 2. 处理尾随逗号
    # 3. 将单引号转为双引号

    result = {}
    raw = raw.strip()

    # 逐对 key: value 解析
    # 匹配模式: key: value, 其中 value 可以是 string, array, 或 nested object
    i = 0
    while i < len(raw):
        # 跳过空白和逗号
        while i < len(raw) and raw[i] in " \t\n\r,":
            i += 1
        if i >= len(raw):
            break

        # 跳过注释
        if raw[i : i + 2] == "//":
            nl = raw.find("\n", i)
            i = (nl + 1) if nl != -1 else len(raw)
            continue

        # 解析 key
        key_start = i
        while i < len(raw) and raw[i] not in ":":
            i += 1
        key = raw[key_start:i].strip().strip('"').strip("'")
        if not key:
            break

        i += 1  # 跳过冒号

        # 跳过空白
        while i < len(raw) and raw[i] in " \t\n\r":
            i += 1

        if i >= len(raw):
            break

        # 解析 value
        if raw[i] == '"' or raw[i] == "'":
            # 字符串
            quote = raw[i]
            i += 1
            val_start = i
            while i < len(raw):
                if raw[i] == "\\":
                    i += 2
                    continue
                if raw[i] == quote:
                    break
                i += 1
            value = raw[val_start:i]
            i += 1  # 跳过闭合引号
        elif raw[i] == "[":
            # 数组
            depth = 1
            i += 1
            arr_start = i
            in_str = False
            sq = None
            while i < len(raw) and depth > 0:
                ch = raw[i]
                if in_str:
                    if ch == "\\":
                        i += 2
                        continue
                    if ch == sq:
                        in_str = False
                    i += 1
                    continue
                if ch in ('"', "'"):
                    in_str = True
                    sq = ch
                elif ch == "[":
                    depth += 1
                elif ch == "]":
                    depth -= 1
                i += 1
            arr_raw = raw[arr_start : i - 1]
            # 解析数组元素
            value = [
                s.strip().strip('"').strip("'")
                for s in arr_raw.split(",")
                if s.strip()
            ]
        elif raw[i] == "{":
            # 嵌套对象 → 递归解析
            depth = 1
            i += 1
            obj_start = i
            in_str = False
            sq = None
            while i < len(raw) and depth > 0:
                ch = raw[i]
                if in_str:
                    if ch == "\\":
                        i += 2
                        continue
                    if ch == sq:
                        in_str = False
                    i += 1
                    continue
                if ch in ('"', "'"):
                    in_str = True
                    sq = ch
                elif ch == "{":
                    depth += 1
                elif ch == "}":
                    depth -= 1
                i += 1
            value = parse_metadata_value(raw[obj_start : i - 1])
        elif raw[i : i + 4] == "true":
            value = True
            i += 4
        elif raw[i : i + 5] == "false":
            value = False
            i += 5
        elif raw[i : i + 4] == "null":
            value = None
            i += 4
        else:
            # 数字或其他 → 尝试转为数字
            num_end = i
            while num_end < len(raw) and raw[num_end] not in ",}\n\r":
                num_end += 1
            num_str = raw[i:num_end].strip()
            try:
                value = int(num_str)
            except ValueError:
                try:
                    value = float(num_str)
                except ValueError:
                    value = num_str  # fallback to string
            i = num_end

        result[key] = value

        # 跳过逗号
        while i < len(raw) and raw[i] in " \t\n\r":
            i += 1
        if i < len(raw) and raw[i] == ",":
            i += 1

    return result


def parse_mdx(filepath: str) -> dict:
    """解析单个 MDX 文件，返回 metadata dict。"""
    path = Path(filepath)
    if not path.exists():
        print(json.dumps({"error": f"文件不存在: {filepath}"}), file=sys.stderr)
        sys.exit(1)

    content = path.read_text(encoding="utf-8")
    meta_block = extract_metadata_block(content)

    if meta_block is None:
        print(
            json.dumps({"error": "未找到 metadata 块，期望格式: export const metadata = {...}"}),
            file=sys.stderr,
        )
        sys.exit(2)

    try:
        metadata = parse_metadata_value(meta_block)
    except Exception as e:
        print(
            json.dumps({"error": f"metadata 解析失败: {str(e)}", "raw": meta_block[:200]}),
            file=sys.stderr,
        )
        sys.exit(2)

    # 添加文件信息
    metadata["_file"] = str(path.absolute())

    return metadata


def list_articles(content_dir: str) -> list[dict]:
    """列出目录下所有文章的摘要。"""
    results = []
    content_path = Path(content_dir)
    if not content_path.exists():
        return results

    for mdx_file in sorted(content_path.glob("*.mdx")):
        try:
            meta = parse_mdx(str(mdx_file))
            results.append(
                {
                    "file": mdx_file.name,
                    "title": meta.get("title", "(无标题)"),
                    "slug": meta.get("slug", ""),
                    "date": meta.get("date", ""),
                    "tags": meta.get("tags", []),
                    "platforms": meta.get("platforms", {}),
                }
            )
        except SystemExit:
            # 解析失败的文件也列出，但标记错误
            results.append(
                {
                    "file": mdx_file.name,
                    "title": "(解析失败)",
                    "slug": "",
                    "date": "",
                    "tags": [],
                    "platforms": {},
                    "_error": True,
                }
            )

    return results


def main():
    if len(sys.argv) < 2:
        print("用法: python parse-mdx.py <filepath>", file=sys.stderr)
        print("      python parse-mdx.py --dir <content_dir>", file=sys.stderr)
        print("      python parse-mdx.py --list <content_dir>", file=sys.stderr)
        sys.exit(1)

    arg = sys.argv[1]

    if arg == "--dir" or arg == "--list":
        content_dir = sys.argv[2] if len(sys.argv) > 2 else "."
        articles = list_articles(content_dir)
        if arg == "--list":
            # 只输出 slug 和 title
            for a in articles:
                status = "❌" if a.get("_error") else "✅"
                print(f"  {status} [{a['slug']}] {a['title']} — {a.get('date', '?')}")
        else:
            print(json.dumps(articles, ensure_ascii=False, indent=2))
    else:
        metadata = parse_mdx(arg)
        print(json.dumps(metadata, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
