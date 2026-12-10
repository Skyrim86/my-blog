#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把「回归分析」课程项目的 Markdown 导入博客，并生成「数学工具库」数据。

用法（在仓库根执行）：
    python tools/course-import/import_course.py            # 生成 / 更新内容与数据
    python tools/course-import/import_course.py --check    # 只比对，与源不一致时退出码 1（CI 用）
    python tools/course-import/import_course.py --dry-run  # 只打印将要改动的文件

唯一事实源是**课程项目目录**（默认 D:\\Study\\courses\\回归分析，可用 --project 覆盖；
DEFAULT_PROJECT 是写死的本机路径，换机器或项目挪过位置时先 --dry-run 看它找没找对）。
课程项目 2026-09-21 起改成 A–G 前缀目录，本脚本随之对齐（旧布局「笔记/作业/实验/工具」已不存在）：

  - A笔记/NN_*.md                     ──▶ <chapter>/notes/index.md 的**正文**（整章一篇，仍按 § 可拆页）
  - B习题/NN_*_{1,2,3}_{档}_{题目,解答}.md ──▶ <chapter>/homework[-0N]/index.md
        三档各一页（简单与中档 / 困难 / 定义与开放性讨论）；题目与解答合成一页，
        解答侧的标题降一级（两边都有「## 题 N …」，同页两份会撞目录与锚点）
  - E实验/<lab>/笔记.md + figs/       ──▶ <chapter>/lab/index.md 的正文与 bundle 内的图
  - G数学工具/00_数学工具.md 的条目    ──▶ data/math-toolbox.json（工具卡）
  - C卡片/NN_*.md 里的卡片块           ──▶ data/math-toolbox.json（课程定理卡）

  --chapter NN 只导入指定章的**正文**；卡片与数学库是课程级产物，任何时候都全量重建。

front matter 不归本脚本管：材料页骨架由 scripts/new-content.sh 生成，脚本只替换正文；
data/math-toolbox.json 是纯数据文件。**不要在博客里手改这些产物**——下次导入会覆盖。
改内容请改课程项目里的源文件，然后重跑本脚本。
"""
from __future__ import annotations

import argparse
import datetime
import json
import re
import shutil
import sys
from pathlib import Path

try:
    import yaml  # 读 data/math-branches.yaml；CI 不跑导入，只有本地需要
except ImportError:  # pragma: no cover
    yaml = None

REPO = Path(__file__).resolve().parents[2]
DEFAULT_PROJECT = Path(r"D:\Study\courses\回归分析")
# 源文件相对课程根的路径（目录前缀见课程根 AGENTS.md 第 2 节）
PROBLEM_DIR = "B习题"
TOOL_FILE_REL = Path("G数学工具") / "00_数学工具.md"
# 章笔记插图：A笔记/figs/ 下按「章号_」前缀分流（01_l2_projection.svg …），生成脚本在 _src/
NOTES_FIGS_DIR = Path("A笔记") / "figs"
COURSE = "regression-analysis"

# 章 → 博客章节目录 / 源文件。课程侧一章一件笔记、三档习题、一章一份卡片；
# 材料页目录名决定章节页上的分组（notes→笔记、homework*→习题、lab*→实验）。
MODULES = [
    {
        "module": "M1",
        "chapter": "chapter-01",
        "stem": "01_回归分析与建模",
        "notes": [{"src": "A笔记/01_回归分析与建模.md", "dir": "notes", "first": 1, "last": 999}],
        "homework": [("1", "简单与中档", "homework"),
                     ("2", "困难", "homework-02"),
                     ("3", "定义与开放性讨论", "homework-03")],
        "cards": "C卡片/01_回归分析与建模.md",
        "labs": [],
    },
    {
        "module": "M1",
        "chapter": "chapter-02",
        "stem": "02_简单线性回归",
        "notes": [{"src": "A笔记/02_简单线性回归.md", "dir": "notes", "first": 1, "last": 999}],
        "homework": [("1", "简单与中档", "homework"),
                     ("2", "困难", "homework-02"),
                     ("3", "定义与开放性讨论", "homework-03")],
        "cards": "C卡片/02_简单线性回归.md",
        "labs": [("E实验/REG_Lab02/笔记.md", "lab", "E实验/REG_Lab02/figs")],
    },
    {
        "module": "M1",
        "chapter": "chapter-03",
        "stem": "03_多元线性回归",
        "notes": [{"src": "A笔记/03_多元线性回归.md", "dir": "notes", "first": 1, "last": 999}],
        "homework": [("1", "简单与中档", "homework"),
                     ("2", "困难", "homework-02"),
                     ("3", "定义与开放性讨论", "homework-03")],
        "cards": "C卡片/03_多元线性回归.md",
        # REG_Lab03/04 目录里只有 .Rmd/.html，没有 笔记.md，所以本包目前只有 02 章有实验页
        "labs": [],
    },
    {
        "module": "M2",
        "chapter": "chapter-04",
        "stem": "04_模型充分性检验",
        "notes": [{"src": "A笔记/04_模型充分性检验.md", "dir": "notes", "first": 1, "last": 999}],
        "homework": [("1", "简单与中档", "homework"),
                     ("2", "困难", "homework-02"),
                     ("3", "定义与开放性讨论", "homework-03")],
        "cards": "C卡片/04_模型充分性检验.md",
        "labs": [],
    },
]

# 工具库引用纪律：正文只写结论的名字（「由全方差律」「见 Fisher 引理」），
# 不写「工具 k.m」这类编号——编号不进 UI（只作锚点 id 与短代码参数）。这个正则是「旧写法残留」的探测器。
STRAY_TOOL_REF = re.compile(r"【工具\s*(\d+)\.(\d+)】")
TOOL_HEAD = re.compile(r"^###\s+(\S.*?)\s*\{#((?:tool|thm)-[0-9-]+)\}\s*$")
ALIAS_RE = re.compile(r"^<!--\s*别名\s*[:：]\s*(.+?)\s*-->\s*$")
KIND_PRIMARY = ("定义", "定理", "命题", "引理", "推论", "性质")
KIND_FALLBACK = ("设定", "注", "注意", "例")
THM_HEAD = re.compile(
    r"^\*\*(定理|命题|推论|引理|定义|性质)\s*([0-9]+(?:\.[0-9]+)*)?\s*(?:（([^）]*)）)?\*\*\s*"
)
TOOL_JSON = REPO / "data" / "math-toolbox.json"
# 数学库（/library/）的分支体系：卡片 → 数学分支的归属规则（改这里，不改生成产物）
BRANCHES_FILE = REPO / "data" / "math-branches.yaml"

FM_RE = re.compile(r"\A---\r?\n.*?\r?\n---\r?\n", re.S)


# --------------------------------------------------------------------------- #
# 通用工具
# --------------------------------------------------------------------------- #
def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")


SEC_HEAD = re.compile(r"^##\s+§\s*(\d+)")

# 题目文件第二行的「解答见 `…_解答.md`」是源文件之间的指引，博客上解答就在同页，导入时删掉。
SEE_ANSWER_RE = re.compile(r"^\s*解答见[^\n]*\n?", re.M)


def demote_headings(text: str) -> str:
    """二、三级标题各降一级（合成页里题目与解答各成一个二级节，见 MODULES 上方说明）。

    只动标题行，且跳过围栏代码块——习题解答里贴代码是常态。
    """
    out, fence = [], False
    for ln in text.split("\n"):
        stripped = ln.lstrip()
        if stripped.startswith("```") or stripped.startswith("~~~"):
            fence = not fence
        elif not fence:
            m = re.match(r"^(#{2,3})\s+(\S.*)$", ln)
            if m:
                ln = "#" + m.group(1) + " " + m.group(2)
        out.append(ln)
    return "\n".join(out)


def merge_homework(ti_raw: str, jie_raw: str) -> str:
    """题目 + 解答 → 一页：`## 题目` / `## 解答` 两个二级节，内部标题降一级。"""
    ti = demote_headings(SEE_ANSWER_RE.sub("", clean_body(ti_raw))).strip()
    jie = demote_headings(clean_body(jie_raw)).strip()
    return "## 题目\n\n%s\n\n---\n\n## 解答\n\n%s\n" % (ti, jie)


def split_notes(text: str, first: int, last: int) -> str:
    """只保留 `## §first` 到 `## §last` 之间的小节（理由见 MODULES["notes"]）。

    切分点是二级标题；没有 § 号的二级标题（附录）**归到最后一组**（`last >= 999`），
    否则附录会被静默丢掉——页面的 description 里写着「附…索引与陷阱清单」，
    正文里却没有，两边对不上（2026-09-15 修）。
    """
    keep: list[str] = []
    taking = False
    for ln in text.split("\n"):
        if ln.startswith("## "):
            m = SEC_HEAD.match(ln)
            if m:
                taking = first <= int(m.group(1)) <= last
            else:
                taking = last >= 999
        if taking:
            keep.append(ln)
    body = "\n".join(keep).strip()
    if not body:
        raise SystemExit("✗ split_notes：§%d–§%d 之间没有内容，检查源文件的二级标题格式" % (first, last))
    return body + "\n"


def clean_body(text: str, *, drop_h1: bool = True) -> str:
    """把课程项目的 Markdown 正文整理成博客正文：去 BOM、统一换行、去行尾空白。"""
    text = read_text_text(text)
    lines = text.split("\n")
    while lines and not lines[0].strip():
        lines.pop(0)
    if drop_h1 and lines and lines[0].startswith("# "):
        lines.pop(0)
    lines = [ln.rstrip() for ln in lines]
    while lines and not lines[-1].strip():
        lines.pop()
    return "\n".join(lines) + "\n"


def read_text_text(text: str) -> str:
    return text.replace("\ufeff", "").replace("\r\n", "\n").replace("\r", "\n")


def first_kind(*texts: str) -> str:
    """卡片的第一类别标签：优先 定义/定理/命题/…，其次 设定/注，都没有就叫「结论」。"""
    tags: list[str] = []
    for text in texts:
        for m in re.finditer(r"^\*\*([^*（(]{1,8})", text or "", re.M):
            tags.append(m.group(1).strip())
    for tag in tags:
        if tag in KIND_PRIMARY:
            return tag
    for tag in tags:
        if tag in KIND_FALLBACK:
            return "注" if tag.startswith("注") else tag
    return "结论"


def build_name_table(cards: list) -> list:
    """结论名字 → 卡片的名字表：条目标题 + 它下面的 `<!-- 别名: … -->`。

    长的排在前面，替换时先命中长名字（「幂等二次型与卡方分布」不会被「卡方分布」抢走）。
    名字里带公式的不收：链接文字是纯文本，KaTeX 不会渲染它。
    """
    pairs = []
    for card in cards:
        for name in [card.get("title", "")] + list(card.get("aliases") or []):
            name = (name or "").strip()
            if name and "$" not in name:
                pairs.append((name, card))
    pairs.sort(key=lambda item: len(item[0]), reverse=True)
    return pairs


# 这些区域里的名字一律不接链接：代码块、行内代码、数学区、既有链接、HTML 标签、
# 裸 URL、已有短代码，以及**标题行**。
# 标题必须排除：链接写进 `## §15 极大似然估计` 这种标题里，会顺着 .TableOfContents
# 变成目录里的一串 HAHAHUGOSHORTCODE 占位符，也会污染锚点文本。
# 少一个链接的代价远小于改坏一个公式或一个标题。
SKIP_ZONE = re.compile(
    r"```.*?```|~~~.*?~~~|`[^`\n]*`|\$\$.*?\$\$|\$[^$\n]*\$"      # 代码块、行内代码、数学区
    r"|^#{1,6}\s[^\n]*"                                             # 标题行
    r"|\[[^\]\n]*\]\([^)\n]*\)|<[^>\n]*>|https?://\S+|\{\{[<%].*?[>%]\}\}",
    re.S | re.M,
)


def link_names(text: str, table: list, form: str, *, self_id: str = "") -> str:
    """把出现过的结论名字换成引用。

    form="shortcode" —— 课程正文：{{< tool "1.9" "全方差律" >}}，构建期渲染成可点击的链接，
    点了就地展开卡片。form="card" —— 卡片内容：Markdown 链接 [名字](#card-tool-1-9)，
    由 toolbox-md.html 再改写成目标卡片页地址。

    卡片不引用自己（self_id 命中时保持纯文本）。
    """
    if not text or not table:
        return text
    lookup = {}
    for name, card in table:
        lookup.setdefault(name, card)
    pattern = re.compile("|".join(re.escape(name) for name in lookup))

    def repl(m: re.Match) -> str:
        name = m.group(0)
        card = lookup[name]
        if self_id and card["id"] == self_id:
            return name
        if form == "card":
            return "[%s](#%s)" % (name, "card-" + card["id"])
        return '{{< tool "%s" "%s" >}}' % (card["num"], name)

    out, pos = [], 0
    for zone in SKIP_ZONE.finditer(text):
        out.append(pattern.sub(repl, text[pos:zone.start()]))
        out.append(zone.group(0))
        pos = zone.end()
    out.append(pattern.sub(repl, text[pos:]))
    return "".join(out)


def write_page_body(path: Path, body: str) -> str:
    """只替换 index.md 的正文，front matter 原样保留。返回改动类型描述。"""
    if not path.exists():
        raise SystemExit("✗ 找不到 %s —— 先用 scripts/new-content.sh 建好骨架" % path)
    old = read_text(path)
    m = FM_RE.match(old)
    if not m:
        raise SystemExit("✗ %s 没有 front matter" % path)
    new = old[: m.end()] + "\n" + body
    order = "unchanged" if new == old else "changed"
    return order, new


# --------------------------------------------------------------------------- #
# 工具卡 / 定理卡抽取
# --------------------------------------------------------------------------- #
def split_blocks(content: str) -> list[str]:
    """按空行切段（Markdown 的段落单位）。"""
    parts, buf = [], []
    for ln in content.split("\n"):
        if ln.strip():
            buf.append(ln)
        elif buf:
            parts.append("\n".join(buf).strip())
            buf = []
    if buf:
        parts.append("\n".join(buf).strip())
    return parts


def head_tag(par: str) -> str:
    m = re.match(r"^\*\*([^*]{1,60})\*\*", par)
    return m.group(1).strip() if m else ""


# 这些段首标签仍属于卡片内部（证明 / 陈述 / 用途 / 注）
CARD_HEAD_KEEP = ("证明", "命题", "定义", "推论", "引理", "性质", "用途", "注", "注意", "设定", "例")


def is_card_end_head(par: str) -> bool:
    """段首加粗但不是卡片内部标签 —— 属于正文的下一节，卡片到此为止。

    例：`**这个证明值得记住的三点**`、`**结论的强度分级**` 不是定理本身的内容。
    """
    tag = head_tag(par)
    return bool(tag) and not tag.startswith(CARD_HEAD_KEEP)


def assemble(parts: list[str]) -> dict:
    """按**原有顺序**切分：body → proof → usage → note（顺序切分，不重排段落）。"""
    out = {"body": [], "proof": [], "usage": [], "note": []}
    mode = "body"
    for par in parts:
        tag = head_tag(par)
        if tag.startswith("证明"):
            mode = "proof"
        elif tag.startswith("用途"):
            mode = "usage"
        elif tag.startswith("注") or tag.startswith("注意"):
            mode = "note"
        out[mode].append(par)
    return {k: ("\n\n".join(v).strip() if v else "") for k, v in out.items()}


def parse_tool_file(path: Path) -> tuple[list[dict], list[dict]]:
    """解析 工具/00_数学工具.md：返回 (分组, 卡片)。

    条目形态：

        ### 全期望律与全方差律 {#tool-1-2}
        <!-- 别名: 全期望律、全方差律 -->

    标题就是结论的名字（正文里直接写它，导入时按名字接上链接）；{#tool-1-2} 是稳定 id，
    只在锚点与 `{{< tool "1.2" >}}` 的参数里用，不进 UI；别名给正文用更短的叫法
    （如「全方差律」）。
    """
    groups, cards = [], []
    cur: dict | None = None
    buf: list[str] = []

    def flush() -> None:
        nonlocal cur, buf
        if cur is not None:
            content = "\n".join(buf).strip()
            content = re.sub(r"\n+---+\s*$", "", content).strip()
            card = dict(cur)
            card.update(assemble(split_blocks(content)))
            # 名字接线在 build_toolbox 里统一做：那时才拿得到完整的名字表
            card["kind"] = card["kind"] or first_kind(card["body"], card["proof"], card["usage"], card["note"])
            require_name(card, str(path))
            cards.append(card)
        cur, buf = None, []

    for ln in read_text(path).split("\n"):
        m_group = re.match(r"^##\s+(\d+)\s+(.*)$", ln)
        m_card = TOOL_HEAD.match(ln)
        m_alias = ALIAS_RE.match(ln)
        m_sub = re.match(r"^###\s+", ln)
        if m_group:
            flush()
            groups.append({"key": m_group.group(1), "name": m_group.group(2).strip(), "kind": "tool"})
            continue
        if m_card and m_card.group(2).startswith("tool-"):
            flush()
            _, k, n = m_card.group(2).split("-")
            cur = {
                "id": m_card.group(2),
                "num": "%s.%s" % (k, n),
                "label": "%s.%s" % (k, n),
                "kind": "",
                "title": m_card.group(1).strip(),
                "aliases": [],
                "group": k,
            }
            continue
        if m_alias and cur is not None:
            cur["aliases"] = [a.strip() for a in re.split(r"[、,，]", m_alias.group(1)) if a.strip()]
            continue
        if m_sub and cur is not None:
            flush()
            continue
        if cur is not None:
            buf.append(ln)
    flush()
    return groups, cards


def parse_note_theorems(path: Path, module: str, chapter: str, material: str) -> tuple[list[dict], list[dict]]:
    """解析笔记里的 定理/命题/推论/引理/定义 块（带编号的才收；没写名字的直接报错）。"""
    cards: list[dict] = []
    lines = read_text(path).split("\n")
    i, n = 0, len(lines)
    while i < n:
        m = THM_HEAD.match(lines[i])
        if not m or not m.group(2):
            i += 1
            continue
        kind, num, title = m.group(1), m.group(2), (m.group(3) or "").strip()
        head_rest = THM_HEAD.sub("", lines[i]).strip()
        buf: list[str] = [head_rest] if head_rest else []
        parts: list[str] = []

        def flush_part() -> None:
            if buf:
                parts.append("\n".join(buf).strip())
                buf.clear()

        j = i + 1
        while j < n:
            ln = lines[j]
            if THM_HEAD.match(ln) or re.match(r"^#{1,4}\s", ln) or re.match(r"^-{3,}\s*$", ln):
                break
            if not ln.strip():
                flush_part()
                j += 1
                continue
            # 段首出现「非卡片标签」的加粗行 → 卡片结束（该段属于正文的下一节）
            if not buf and is_card_end_head(ln):
                break
            buf.append(ln)
            j += 1
        flush_part()
        if parts:
            card = {
                "id": "thm-%s" % num.replace(".", "-"),
                "num": num,
                "label": "%s %s" % (kind, num),
                "kind": kind,
                "title": title,
                "group": module,
                "material": material,
            }
            card.update(assemble(parts))
            require_name(card, "%s 第 %d 行" % (path, i + 1))
            cards.append(card)
        i = j
    groups = [{"key": module, "name": "%s 的定理与定义" % module, "kind": "course"}]
    return groups, cards


def load_branches(path: Path) -> dict:
    """读数学库的分支表（data/math-branches.yaml）：大类 → 细分 + 卡片归属规则。

    校验在这里一次做足：细分 key 会进生成产物、被模板当锚点用，重复或悬空都会在页面里
    变成静默的错误分组，所以宁可导入时就把错误喊出来。
    """
    if yaml is None:
        raise SystemExit("✗ 读 %s 需要 PyYAML（pip install pyyaml）" % path)
    if not path.exists():
        raise SystemExit("✗ 找不到分支表 %s" % path)
    cfg = yaml.safe_load(read_text(path)) or {}
    branches = cfg.get("branches") or []
    if not branches:
        raise SystemExit("✗ %s 里没有 branches" % path)
    section_parent: dict[str, str] = {}
    for b in branches:
        key = b.get("key")
        if not key:
            raise SystemExit("✗ %s 有分支缺 key" % path)
        sections = b.get("sections") or []
        if not sections:
            raise SystemExit("✗ %s 的分支 %s 没有 sections（细分）" % (path, key))
        for s in sections:
            skey = s.get("key")
            if not skey:
                raise SystemExit("✗ %s 的分支 %s 有细分缺 key" % (path, key))
            if skey in section_parent:
                raise SystemExit("✗ %s 的细分 key %s 重复" % (path, skey))
            section_parent[skey] = key
    keys = [b["key"] for b in branches]
    if len(set(keys)) != len(keys):
        raise SystemExit("✗ %s 的分支 key 有重复" % path)
    if cfg.get("default") not in section_parent:
        raise SystemExit("✗ %s 的 default=%s 不是任何细分" % (path, cfg.get("default")))
    for table, mapping in (cfg.get("assign") or {}).items():
        if table not in SECTION_LOOKUPS:
            raise SystemExit("✗ %s 的 assign.%s 不是可用维度（%s）" % (path, table, "/".join(SECTION_LOOKUPS)))
        for value, hit in (mapping or {}).items():
            if hit not in section_parent:
                raise SystemExit("✗ %s 的 assign.%s.%s=%s 不是任何细分" % (path, table, value, hit))
    cfg["section_parent"] = section_parent
    return cfg


# 归属规则的匹配顺序：细 → 粗。groups 与 modules 都查 card["group"]，
# 但工具卡的分组号（"1"–"6"）与课程定理卡的模块号（"M1"）不会互相命中，所以共用一个字段。
SECTION_LOOKUPS = ("cards", "nums", "groups", "modules", "courses")

# --------------------------------------------------------------------------- #
# 卡片的主次关系：**附属结论**（引理 / 推论 / 性质）挂在哪个**主卡**下面
#
# 这一步在**导入时算好**、写进每张卡的 parents 字段（与 branch/section 一样是"生成时就写进
# JSON"），模板不再现算。手写表 data/card-parents.yaml 覆盖规则 —— 引理是公用工具，
# 一条常服务好几个定理，规则推不出来，只能逐条点（为什么是手写：正文里那 48 处交叉引用
# 全是引工具卡，没有一处引引理）。
# --------------------------------------------------------------------------- #
ACCESSORY_KINDS = ("引理", "推论", "性质")
# 附属结论优先找的主卡类别：性质是「某个东西的性质」，所以找定义/概念；引理与推论找定理/命题。
ACCESSORY_PREFERRED = {
    "引理": ("定理", "命题"),
    "推论": ("定理", "命题"),
    "性质": ("定义", "概念"),
}
PARENTS_FILE = REPO / "data" / "card-parents.yaml"


def card_section_keys(card: dict, table: str) -> list:
    """按维度取查表用的**候选**值（细 → 粗，取第一个命中）：卡片 id / 编号 / 分组号 / 课程。

    nums 给两个候选：**全编号**（"02.10"，2026-10 起课程卡片按「章.序」统一编号）与它的**章号**
    （"02"）。分支表因此只需写少数例外、其余按章兜底 —— 一章十几个条目逐条登记没人维护得住。
    旧编号（`thm-4-4`，编号里放的是 § 号）同样按第一段命中，向后兼容。
    """
    if table == "cards":
        return [card.get("id")]
    if table == "nums":
        num = str(card.get("num") or "")
        cid = str(card.get("id") or "")
        if not (cid.startswith("thm-") and num):
            return []
        keys = [num]
        coarse = num.split(".", 1)[0]
        if coarse != num:
            keys.append(coarse)
        return keys
    if table == "courses":
        return [card.get("course")]
    return [card.get("group")]


def section_of(card: dict, cfg: dict) -> str:
    """卡片 → 细分 key：cards > nums > groups > modules > courses > default。"""
    assign = cfg.get("assign") or {}
    for table in SECTION_LOOKUPS:
        table_map = assign.get(table) or {}
        for key in card_section_keys(card, table):
            hit = table_map.get(key) if key is not None else None
            if hit:
                return hit
    return cfg["default"]


def load_parent_table(path: Path) -> dict:
    """读 data/card-parents.yaml：卡片 id → 主卡 id 列表（手写，覆盖规则）。

    只该出现在「规则推不出来」的地方（当前是三张公用引理）。文件不存在不算错：没有它就全靠规则。
    """
    if not path.exists():
        return {}
    if yaml is None:
        raise SystemExit("✗ 读 %s 需要 PyYAML（pip install pyyaml）" % path)
    cfg = yaml.safe_load(read_text(path)) or {}
    table: dict = {}
    for item in cfg.get("parents") or []:
        cid = item.get("card")
        if not cid:
            raise SystemExit("✗ %s 里有一条没写 card" % path)
        if cid in table:
            raise SystemExit("✗ %s 里 %s 写了两遍" % (path, cid))
        table[cid] = [str(x) for x in (item.get("onto") or [])]
    return table


def section_key_of(card: dict):
    """卡片所在的「节」：**同一个来源内部**按编号的第一段分组；分不出节就返回 None。

    来源必须分开：工具卡的分组号（tool-2-x）与课程笔记的节号（thm-2-x）会撞上同一个数字，
    但它们不是同一节（工具分组的「2 正态分布与抽样分布」≠ 笔记 §2「简单线性回归模型」），
    混在一起找主卡会挂错。
    """
    cid = card.get("id", "")
    num = str(card.get("num") or "")
    if "." not in num:
        return None
    prefix = cid.split("-", 1)[0] if "-" in cid else ""
    return (prefix, num.split(".", 1)[0])


def attach_parents(cards: list, table: dict, path: Path) -> None:
    """给每张卡写 parents（主卡 id 列表）：表里的优先，其余按规则推。

    规则：同一「节」里、排在它前面最近的那个主卡；附属结论按自己的类别优先找特定类别的主卡
    （性质找定义/概念，引理与推论找定理/命题），找不到就退回「前面最近的主卡」。
    主卡的 parents 一律为空 —— **只挂两层**，不给附属结论再挂附属结论。
    """
    known = {c["id"] for c in cards}
    for cid, onto in table.items():
        if cid not in known:
            raise SystemExit("✗ %s：%s 不是任何一张卡片的 id" % (path, cid))
        for pid in onto:
            if pid not in known:
                raise SystemExit("✗ %s：%s 的主卡 %s 不存在" % (path, cid, pid))
            if pid == cid:
                raise SystemExit("✗ %s：%s 把自己当主卡了" % (path, cid))

    by_id = {c["id"]: c for c in cards}
    last_principal: dict = {}   # 节 → 该节上一个主卡
    last_preferred: dict = {}   # (节, 类别) → 该节上一个该类别的主卡
    for card in cards:
        kind = card.get("kind") or ""
        key = section_key_of(card)
        if kind not in ACCESSORY_KINDS:
            card["parents"] = []
            if key is not None:
                last_principal[key] = card["id"]
                last_preferred[(key, kind)] = card["id"]
            continue

        if card["id"] in table:
            parents = table[card["id"]]
        else:
            parents = []
            for pk in ACCESSORY_PREFERRED.get(kind, ()):
                if (key, pk) in last_preferred:
                    parents = [last_preferred[(key, pk)]]
                    break
            if not parents and key in last_principal:
                parents = [last_principal[key]]

        for pid in parents:
            pkind = by_id[pid].get("kind") or ""
            if pkind in ACCESSORY_KINDS:
                raise SystemExit(
                    "✗ %s：%s（%s）挂到了附属结论 %s（%s）下面 —— 只挂主卡，不给附属结论再挂附属结论"
                    % (path, card["id"], kind, pid, pkind)
                )
        card["parents"] = parents


def build_toolbox(project: Path, cfg: dict) -> tuple[dict, list]:
    """生成 data/math-toolbox.json 的内容：(卡片 + 分组 + 分支, 名字表)。

    两遍：先把工具卡与课程定理卡解析出来，用条目的标题/别名建名字表，
    再给所有卡片的正文按名字接上引用（卡片互引，不引用自己）。
    """
    groups: list[dict] = []
    tool_cards: list[dict] = []
    thm_cards: list[dict] = []
    tool_file = project / TOOL_FILE_REL
    if not tool_file.exists():
        raise SystemExit("✗ 找不到 %s" % tool_file)
    g, c = parse_tool_file(tool_file)
    groups += g
    tool_cards += c
    # 课程卡片的事实源是 C卡片/NN_*.md（课程侧的卡片交付件：卡面 + 用途 + 注），不是笔记：
    # 同一批结论在笔记里是讲解体、在卡片里是逐条改写过的短卡，两者逐字重合由课程侧的
    # card_overlap.py 门禁看着。解析器共用一套 —— 卡片文件里的 `**定义 NN.k（名字）**` 就是块首。
    for mod in MODULES:
        src = project / mod["cards"]
        if not src.exists():
            raise SystemExit("✗ 找不到卡片文件 %s" % src)
        g, c = parse_note_theorems(src, mod["module"], mod["chapter"], "cards")
        groups += g
        thm_cards += c
    for card in tool_cards + thm_cards:
        for key in ("body", "proof", "usage", "note"):
            card.setdefault(key, "")
    tool_cards = [x for x in tool_cards if x.get("body") or x.get("proof")]
    thm_cards = [x for x in thm_cards if x.get("body") or x.get("proof")]

    table = build_name_table(tool_cards)
    for card in tool_cards + thm_cards:
        for key in ("body", "proof", "usage", "note"):
            card[key] = link_names(card[key], table, "card", self_id=card["id"])
        # 每张卡记住自己属于哪门课、哪个数学分支（大类）与细分：数学库（/library/）靠这几个字段汇总
        card["course"] = COURSE
        card["section"] = section_of(card, cfg)
        card["branch"] = cfg["section_parent"][card["section"]]

    # 主次关系（附属结论挂主卡）：规则 + data/card-parents.yaml 的手写覆盖
    attach_parents(tool_cards + thm_cards, load_parent_table(PARENTS_FILE), PARENTS_FILE)

    # 跨章重名的卡片：一门课四章各写一遍同样的结论，名字撞在一起（一元的 Gauss–Markov 与
    # 多元的 Gauss–Markov、两处「决定系数与调整决定系数」、「模型充分性」、「正态误差下的
    # 抽样分布」）。名字是课程侧的事实（正文按名字引用、不要为此改课包），但卡片墙上两张
    # 同名卡分不出谁是谁，卡片页 <title> 也会相同（check-frontmatter 警告）。**只在重名时**
    # 补一个章号限定，墙、卡片页、搜索三处一起可辨；不重名的卡一个字都不动。
    names = {}
    for card in tool_cards + thm_cards:
        key = (plain_card_title(card["title"]), card["kind"])
        names[key] = names.get(key, 0) + 1
    for card in tool_cards + thm_cards:
        key = (plain_card_title(card["title"]), card["kind"])
        num = str(card.get("num") or "")
        if names[key] > 1 and "." in num:
            card["title"] = "%s · %s 章" % (card["title"], num.split(".", 1)[0])

    toolbox = {
        "note": "由 tools/course-import/import_course.py 从课程项目生成，勿手改。",
        "courses": [{"key": COURSE, "name": "回归分析"}],
        # 分支体系来自 data/math-branches.yaml（不是生成产物）：大类 → 细分，模板按 key 取卡片
        "branches": [
            {
                "key": b["key"],
                "name": b.get("name", b["key"]),
                "summary": b.get("summary", ""),
                "sections": [
                    {"key": s["key"], "name": s.get("name", s["key"]), "summary": s.get("summary", "")}
                    for s in b["sections"]
                ],
            }
            for b in cfg["branches"]
        ],
        "groups": groups,
        "cards": tool_cards + thm_cards,
    }
    return toolbox, table


# --------------------------------------------------------------------------- #
# 主流程
# --------------------------------------------------------------------------- #
TOOLBOX_DIR = REPO / "content" / "courses" / COURSE / "toolbox"

# 卡片标题里可能有公式（如「$F$ 检验」「$\hat\sigma^2$ 无偏」）。data/math-toolbox.json 里的 title
# 由模板用 RenderString 渲染，卡片上显示的是真公式；但**写进 front matter 的 title 不经过
# Markdown/KaTeX** —— 它要进 <title>、列表卡片与「相关内容」区块，裸 `$` 会原样露出来。
# 所以这里降级成纯文本：能取其文字就取文字（「$F$ 检验」→「F 检验」），取不到（span 里是
# `\hat\sigma^2` 这类命令）就把这一段整个丢掉（「$\hat\sigma^2$ 无偏」→「无偏」）。
# 名字**必须存在**（require_name 会拦住无名卡），这里只决定「名字怎么进 front matter」。
MATH_SPAN_RE = re.compile(r"\$([^$]*)\$")


def plain_card_title(title: str) -> str:
    def _keep(match: re.Match) -> str:
        inner = match.group(1).strip()
        return "" if "\\" in inner else inner

    return re.sub(r"\s{2,}", " ", MATH_SPAN_RE.sub(_keep, title)).strip()


def require_name(card: dict, where: str) -> None:
    """收卡时就把「这张卡有没有名字」问清楚，没有就报错退出。

    无名卡在页面上会退化成一个裸类别词（2026-09-19 之前的「引理 4.1」就是这么来的：笔记里
    写成 `**引理 4.1**`、没给 `（名字）`，导入器照收，卡片墙上就是一片「引理 4.1 / 命题 4.6」）。
    整段是公式的名字同样不行 —— 卡片页 h1 与 <title> 走 plain_card_title，那里会变成空串，
    等于没名字。两件事是同一个病，所以在这一处一次拦住，不留到页面上显形。
    """
    name = (card.get("title") or "").strip()
    if not name:
        raise SystemExit(
            "✗ %s：%s 没有名字。源文件里写成 `**%s %s（名字）**` 再重跑导入"
            % (where, card["id"], card["kind"], card["num"])
        )
    if not plain_card_title(name):
        raise SystemExit(
            "✗ %s：%s 的名字「%s」整段是公式，没有可读的纯文本部分（页签与 h1 会变成空标题）"
            % (where, card["id"], name)
        )


def card_page_md(card: dict, weight: int, date_str: str) -> str:
    """卡片页骨架（leaf bundle）：正文为空，模板按目录名从 data 里取卡片。

    为什么每张卡一页：单张卡的 KaTeX 排版树很小，而 80 张卡堆在一页会有 3 MB，
    超过 scripts/report-size.sh 的单页 1.6 MB 预算；拆开之后引用可以指向独立 URL，
    弹窗按需加载同一份内容（见 assets/js/toolbox.js）。
    """
    # 卡片页的标题：名字 + 类别。**不带编号** —— 编号只活在锚点 id、`{{< tool "4.1" >}}`
    # 的参数与搜索关键词里，不再出现在 UI 上（2026-09-19 起，见 docs/features.md ㉑）。
    name = plain_card_title(card.get("title") or "")
    title = "%s（%s）" % (name, card["kind"]) if name else card["kind"]
    return (
        "---\n"
        "# 工具库卡片页：由 tools/course-import/import_course.py 生成，勿手改。\n"
        "# 卡片内容在 data/math-toolbox.json，模板是 layouts/courses/toolcard.html。\n"
        "title: %s\n"
        'layout: "toolcard"\n'
        "date: %s\n"
        "draft: false\n"
        "weight: %d\n"
        "sitemap:\n"
        "  disable: true\n"
        "searchHidden: true\n"
        "---\n" % (json.dumps(title, ensure_ascii=False), date_str, weight)
    )


def card_page_date(path: Path) -> str:
    """卡片页的 date：沿用已存在页面的日期，没有就用今天 —— 重复导入不会天天改日期。"""
    if path.exists():
        m = re.search(r"^date:\s*(\S+)\s*$", read_text(path), re.M)
        if m:
            return m.group(1)
    return datetime.date.today().isoformat()


CARD_DIR_RE = re.compile(r"^(tool|thm)-[0-9]+(-[0-9]+)*$")


def orphan_card_dirs(expected: set) -> list:
    """工具库目录下不再是任何卡片、且名字像卡片 id 的子目录（卡片改名或消失后的残骸）。"""
    out = []
    if not TOOLBOX_DIR.is_dir():
        return out
    for child in sorted(TOOLBOX_DIR.iterdir()):
        if child.is_dir() and CARD_DIR_RE.match(child.name) and child.name not in expected:
            out.append(child)
    return out


def dumps(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=False) + "\n"


def merge_existing_cards(toolbox: dict) -> tuple[list, set]:
    """保留手工覆盖和其他来源的条目，返回手工覆盖 ID 与外部所有权 ID。"""
    if not TOOL_JSON.exists():
        return [], set()
    try:
        old = json.loads(TOOL_JSON.read_text(encoding="utf-8"))
        cards = old["cards"]
        if not isinstance(cards, list):
            raise ValueError("cards 必须为列表")
        ids = [c["id"] for c in cards]
        if not all(isinstance(cid, str) and cid for cid in ids):
            raise ValueError("cards 必须为带 ID 的卡片列表")
        if len(set(ids)) != len(ids):
            raise ValueError("现有卡片 ID 重复")
    except (OSError, ValueError, TypeError, KeyError) as err:
        raise SystemExit(f"✗ 无法读取 {TOOL_JSON}：{err}") from None

    others = [card for card in cards
              if card.get("source") or card.get("course", COURSE) != COURSE]
    foreign_ids = {card["id"] for card in others}
    kept = [card for card in cards if card.get("edited") and card["id"] not in foreign_ids]
    pos = {c["id"]: i for i, c in enumerate(toolbox["cards"])}
    collisions = sorted(foreign_ids & pos.keys())
    if collisions:
        raise SystemExit("✗ 课程卡片 ID 与其他来源冲突，未写盘：" + "、".join(collisions))
    for card in kept:
        if card["id"] in pos:
            toolbox["cards"][pos[card["id"]]] = card
        else:
            toolbox["cards"].append(card)
    toolbox["cards"].extend(others)
    toolbox["courses"].extend(c for c in old.get("courses", []) if c["key"] != COURSE)
    return [card["id"] for card in kept], foreign_ids


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", default=str(DEFAULT_PROJECT))
    ap.add_argument("--check", action="store_true", help="只比对，不写盘")
    ap.add_argument("--dry-run", action="store_true", help="只打印将改动的文件")
    ap.add_argument("--chapter", default="", metavar="NN",
                    help="只导入这一章的正文（如 01）；卡片与数学库仍全量重建")
    args = ap.parse_args()

    project = Path(args.project)
    if not project.exists():
        raise SystemExit("✗ 课程项目目录不存在：%s" % project)
    print(f"=== 课程导入：{project.resolve()} → {REPO}")

    problems: list[str] = []
    plan: list[tuple[str, Path, object]] = []  # (kind, path, payload)

    # 先建数学库数据：正文的「名字 → 卡片」接线要用它的名字表
    toolbox, name_table = build_toolbox(project, load_branches(BRANCHES_FILE))

    def page_body(raw: str, where: str) -> str:
        """课程正文：统一换行、按名字接上卡片引用，并拦下旧写法【工具 k.m】。"""
        body = link_names(clean_body(raw), name_table, "shortcode")
        for m in STRAY_TOOL_REF.finditer(body):
            problems.append("%s 里还有旧写法【工具 %s.%s】——正文只写结论的名字" % (where, m.group(1), m.group(2)))
        return body

    for mod in MODULES:
        chapter = mod["chapter"]
        if args.chapter and not chapter.endswith("-%s" % args.chapter):
            continue
        for item in mod["notes"]:
            src = project / item["src"]
            if not src.exists():
                problems.append("缺少源文件 %s" % src)
                continue
            raw = split_notes(read_text(src), item["first"], item["last"])
            body = page_body(raw, "%s §%s–§%s" % (item["src"], item["first"], item["last"]))
            dst = REPO / "content" / "courses" / COURSE / chapter / item["dir"] / "index.md"
            plan.append(("body", dst, body))
            # 章笔记的插图：A笔记/figs/<章号>_*.svg（按章号前缀分流，_src/ 是生成脚本不进 bundle）。
            # 笔记正文用相对路径引用 figs/xxx.svg，所以图必须落在同一个 leaf bundle 里。
            figs = project / NOTES_FIGS_DIR
            if figs.is_dir():
                for svg in sorted(figs.glob("%s_*" % chapter.rsplit("-", 1)[-1])):
                    plan.append(("copy", dst.parent / "figs" / svg.name, svg))
        for num, label, material in mod["homework"]:
            srcs = {kind: project / PROBLEM_DIR / ("%s_%s_%s_%s.md" % (mod["stem"], num, label, kind))
                    for kind in ("题目", "解答")}
            missing = [str(p) for p in srcs.values() if not p.exists()]
            if missing:
                problems += ["缺少源文件 %s" % m for m in missing]
                continue
            where = "%s 档 %s" % (mod["stem"], label)
            body = page_body(merge_homework(read_text(srcs["题目"]), read_text(srcs["解答"])), where)
            dst = REPO / "content" / "courses" / COURSE / chapter / material / "index.md"
            plan.append(("body", dst, body))
        for src_rel, material, figs_rel in mod["labs"]:
            src = project / src_rel
            if not src.exists():
                problems.append("缺少源文件 %s" % src)
                continue
            body = page_body(read_text(src), src_rel)
            dst = REPO / "content" / "courses" / COURSE / chapter / material / "index.md"
            plan.append(("body", dst, body))
            figs = project / figs_rel
            if figs.is_dir():
                for png in sorted(figs.glob("*")):
                    plan.append(("copy", dst.parent / "figs" / png.name, png))

    # 管理页（「卡片库」页签）手改过的卡片不能被导入覆盖 —— 那是用户在界面上做的修改，
    # 静默冲掉就是数据丢失。带 `edited: true` 的条目整条保留（含它的分类归属，因为
    # 「改过就归你管」这条规则要简单可预期）；想交回给课程项目，删掉该条目的 edited 再重跑。
    preserved, foreign_ids = merge_existing_cards(toolbox)
    if preserved and not args.check:
        print("  ！保留 %d 张在管理页改过的卡（edited: true），导入不覆盖它们：%s"
              % (len(preserved), "、".join(preserved)))

    plan.append(("json", TOOL_JSON, toolbox))

    # 每张卡片一个页面（理由见 card_page_md），并清掉已不属于任何卡片的孤儿目录
    expected = set()
    for i, card in enumerate(toolbox["cards"], start=1):
        if card.get("course", COURSE) == COURSE:
            expected.add(card["id"])
        if card["id"] in foreign_ids:
            continue
        card_dir = TOOLBOX_DIR
        plan.append(("text", card_dir / card["id"] / "index.md",
                     card_page_md(card, i, card_page_date(card_dir / card["id"] / "index.md"))))
    for orphan in orphan_card_dirs(expected):
        plan.append(("rmtree", orphan, None))

    if problems:
        for problem in problems:
            print("✗ " + problem, file=sys.stderr)
        return 1

    # 先验证全部页面骨架，再写产物。缺页或缺 front matter 时整次导入保持原状。
    plan = [(kind, path, write_page_body(path, payload) if kind == "body" else payload)
            for kind, path, payload in plan]
    changed = 0
    for kind, path, payload in plan:
        if kind == "copy":
            same = path.exists() and path.read_bytes() == payload.read_bytes()
            if same:
                continue
            changed += 1
            print(("  = " if args.check else "  → ") + str(path.relative_to(REPO)))
            if not args.check and not args.dry_run:
                path.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(payload, path)
            continue
        if kind == "json":
            new = dumps(payload)
            old = read_text(path) if path.exists() else ""
            if new == old:
                continue
            changed += 1
            print(("  = " if args.check else "  → ") + str(path.relative_to(REPO)) + " (%d 张卡片)" % len(payload["cards"]))
            if not args.check and not args.dry_run:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(new, encoding="utf-8", newline="\n")
            continue
        if kind == "rmtree":
            changed += 1
            print(("  = " if args.check else "  → ") + "删除孤儿卡片页 " + str(path.relative_to(REPO)))
            if not args.check and not args.dry_run:
                shutil.rmtree(path)
            continue
        if kind == "text":
            old = read_text(path) if path.exists() else None
            if old == payload:
                continue
            changed += 1
            print(("  = " if args.check else "  → ") + str(path.relative_to(REPO)))
            if not args.check and not args.dry_run:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(payload, encoding="utf-8", newline="\n")
            continue
        # body
        status, new = payload
        if status == "unchanged":
            continue
        changed += 1
        print(("  = " if args.check else "  → ") + str(path.relative_to(REPO)))
        if not args.check and not args.dry_run:
            path.write_text(new, encoding="utf-8", newline="\n")

    if args.check and changed:
        print("✗ 有 %d 个产物与课程项目不一致（重跑导入脚本）" % changed, file=sys.stderr)
        return 1
    print("✓ %s（%d 个文件%s）" % ("检查通过" if args.check else "导入完成", len(plan), "，未写盘" if (args.check or args.dry_run) else ""))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
