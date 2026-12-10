# Zotero 引用与博客草稿

双击博客根目录的 `Zotero-Skald-Blog.bat`。需要打开 Zotero 桌面应用，并在「设置 → 高级」允许本机应用与 Zotero 通信。工具通过本机接口读取个人文库。目前可按标题、作者或年份搜索。

1. 选中文献并填写页码或章节，点「复制引用」，把 Markdown 粘贴到 Skald 的 Mimir 笔记。
2. 把准备公开的正文连同引用粘贴到工具窗口，填写文章标题和英文短名。多个标签用逗号分隔，沿用博客现有词表。
3. 预览并核对参考文献，确认后保存。生成的草稿在 `content/posts/<英文短名>/index.md`。可在博客管理页继续编辑、检查图片和链接、预览并发布。

同一条目在正文中沿用同一个编号，每次引用可保留自己的页码。文献列表从 Zotero 现读，只写入书目字段和 DOI 或原文链接。生成草稿需要现有的 Python、Git Bash 和 Hugo。工具会保留已有的同名草稿，发布仍从博客管理页操作。

换机器后可用 `bash tools/admin/start.sh --check` 检查解释器、Git Bash、Hugo 和 Zotero 本机端口。批处理使用 `ADMIN_PYTHON` 指定的解释器，未设置时使用 PATH 上的 `python`。Git Bash 可用 `ADMIN_BASH` 指定，也可由 Git 的安装位置发现。
