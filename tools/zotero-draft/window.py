from concurrent.futures import ThreadPoolExecutor
import os
import tkinter as tk
from tkinter import messagebox, ttk
from tkinter.scrolledtext import ScrolledText

import draft


class Window:
    def __init__(self, root):
        self.root = root
        self.executor = ThreadPoolExecutor(max_workers=1)
        self.items = []
        root.title("Zotero 引用与博客草稿")
        root.geometry("900x700")
        root.minsize(680, 560)
        panel = ttk.Frame(root, padding=14)
        panel.pack(fill="both", expand=True)

        ttk.Label(panel, text="1. 搜索 Zotero，复制引用到 Skald 笔记").pack(anchor="w")
        search_row = ttk.Frame(panel)
        search_row.pack(fill="x", pady=6)
        self.query = ttk.Entry(search_row)
        self.query.pack(side="left", fill="x", expand=True)
        self.query.bind("<Return>", lambda _: self.find())
        ttk.Button(search_row, text="搜索", command=self.find).pack(side="left", padx=(6, 0))
        self.results = tk.Listbox(panel, height=6, exportselection=False)
        self.results.pack(fill="x")
        self.results.bind("<Double-1>", lambda _: self.copy())
        locator_row = ttk.Frame(panel)
        locator_row.pack(fill="x", pady=6)
        ttk.Label(locator_row, text="页码或章节（可选）").pack(side="left")
        self.locator = ttk.Entry(locator_row, width=20)
        self.locator.pack(side="left", padx=6)
        ttk.Button(locator_row, text="复制引用", command=self.copy).pack(side="left")
        ttk.Button(locator_row, text="在 Zotero 中打开", command=self.open_item).pack(side="left", padx=6)

        ttk.Label(panel, text="2. 从 Skald 粘贴要公开的正文，保留其中的 Zotero 引用").pack(anchor="w", pady=(10, 6))
        self.body = ScrolledText(panel, height=10, wrap="word", undo=True)
        self.body.pack(fill="both", expand=True)
        fields = ttk.Frame(panel)
        fields.pack(fill="x", pady=8)
        fields.columnconfigure(1, weight=1)
        self.title = self.field(fields, "文章标题", 0)
        self.slug = self.field(fields, "文章地址（英文短名）", 1)
        self.tags = self.field(fields, "博客标签（逗号分隔，可选）", 2)

        ttk.Button(panel, text="预览正文与参考文献", command=self.preview).pack(anchor="e")
        self.status = tk.StringVar(value="请保持 Zotero 桌面应用打开。")
        ttk.Label(panel, textvariable=self.status).pack(anchor="w")
        self.busy = False
        self.query.focus_set()
        self.find()

    def field(self, parent, label, row):
        ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", pady=2)
        entry = ttk.Entry(parent)
        entry.grid(row=row, column=1, sticky="ew", padx=(8, 0), pady=2)
        return entry

    def run(self, task, complete, status):
        if self.busy:
            return
        self.busy = True
        self.status.set(status)
        future = self.executor.submit(task)

        def poll():
            if not future.done():
                self.root.after(70, poll)
                return
            self.busy = False
            try:
                complete(future.result())
            except (ValueError, OSError, TimeoutError) as exc:
                self.status.set("请检查提示后重试。")
                messagebox.showerror("操作未完成", str(exc), parent=self.root)

        self.root.after(70, poll)

    def find(self):
        query = self.query.get().strip()

        def show(items):
            self.items = items
            self.results.delete(0, "end")
            for item in items:
                data = item["data"]
                detail = " · ".join(filter(None, (data.get("title"), data.get("date"))))
                self.results.insert("end", detail or item["key"])
            hint = "（最多显示 50 条，可缩小搜索范围）" if len(items) == 50 else ""
            self.status.set(f"找到 {len(items)} 条文献{hint}" if items else "个人文库没有匹配的文献。")

        self.run(lambda: draft.search(query), show, "正在读取 Zotero 个人文库…")

    def copy(self):
        selected = self.results.curselection()
        if not selected:
            self.status.set("请先选中一条文献。")
            return
        try:
            text = draft.citation(self.items[selected[0]]["key"], self.locator.get())
        except ValueError as exc:
            messagebox.showerror("无法复制引用", str(exc), parent=self.root)
            return
        self.root.clipboard_clear()
        self.root.clipboard_append(text)
        self.status.set("已复制 Markdown 引用，可粘贴到 Skald 笔记里。")

    def open_item(self):
        selected = self.results.curselection()
        if not selected:
            self.status.set("请先选中一条文献。")
            return
        key = self.items[selected[0]]["key"]
        try:
            os.startfile(f"zotero://select/library/items/{key}")
        except OSError as exc:
            messagebox.showerror("无法打开 Zotero 条目", str(exc), parent=self.root)

    def preview(self):
        body = self.body.get("1.0", "end-1c")
        slug, title, tags = self.slug.get().strip(), self.title.get(), self.tags.get()

        def show(rendered):
            self.status.set("请核对公开正文与参考文献。")
            dialog = tk.Toplevel(self.root)
            dialog.title("核对要保存的博客草稿")
            dialog.geometry("780x550")
            dialog.transient(self.root)
            view = ScrolledText(dialog, wrap="word")
            view.pack(fill="both", expand=True, padx=10, pady=10)
            view.insert("1.0", rendered)
            view.configure(state="disabled")

            def save():
                def done(path):
                    dialog.destroy()
                    self.status.set(f"已保存草稿：{path.relative_to(draft.ROOT)}")
                    if messagebox.askyesno("草稿已保存", "打开草稿所在文件夹？", parent=self.root):
                        os.startfile(path.parent)

                self.run(lambda: draft.create_draft(slug, title, tags, rendered), done, "正在保存博客草稿…")

            ttk.Button(dialog, text="保存为博客草稿", command=save).pack(pady=(0, 10))

        self.run(lambda: draft.render(body, lambda key: draft.get_json(f"/{key}")["data"]),
                 show, "正在生成参考文献预览…")


if __name__ == "__main__":
    root = tk.Tk()
    window = Window(root)
    root.mainloop()
    window.executor.shutdown(cancel_futures=True)
