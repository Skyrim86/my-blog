"""把管道/重定向下的标准输出固定为 UTF-8，避免 Windows 代码页把中文输出变成乱码。"""
from __future__ import annotations

import sys


def utf8_pipe() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            if not stream.isatty():
                stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
