"""Course Studio 嵌入/响应式 UI 契约测试（静态、无需浏览器）。

验证 2.6 的界面改造没有被回退：
- 嵌入 Studio 时只有一条工作区导航（#embedBar），不再生成旧 #embedNav / 重复大标题；
- 嵌入 iframe 内只有一个滚动区（.main），外层 Studio 管理的预览栏不在子页重复；
- 独立入口：--no-preview 不再占用一列起不来的预览；有预览时可收起并用顶栏按钮恢复；
- 章节编辑器在短嵌入视口默认收起「标题与简介」，编辑工具栏吸顶；
- 全部既有能力/接口字符串（预览路径上报、发布锁定、唯一 --all 发布、主题消息）仍在。

真实浏览器验收另见过程区 work/iterlight-2.6/course-studio/（Playwright 脚本与截图）。
"""
from __future__ import annotations

import re
import unittest
from pathlib import Path

UI = Path(__file__).resolve().parent / "ui"


def read(name: str) -> str:
    return (UI / name).read_text(encoding="utf-8")


class CourseStudioUiContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = read("index.html")
        cls.css = read("course-studio.css")
        cls.js = read("course-studio.js")

    def test_embed_has_one_context_bar_and_no_legacy_embed_nav(self):
        for needle in ('id="embedBar"', 'id="embedCourseSelect"', 'id="embedTabs"',
                       'data-embed-tab="info"', 'data-embed-tab="resources"',
                       'data-embed-tab="readers"', 'data-embed-tab="pdf"',
                       'data-embed-go="validate"', 'data-embed-go="publish"',
                       'id="embedPreviewState"'):
            self.assertIn(needle, self.html)
        self.assertNotIn('id="embedNav"', self.html)
        self.assertNotIn("createElement('div');\n    nav.id = 'embedNav'", self.js)
        self.assertNotIn("embedNav", self.js)
        self.assertNotIn("embed-nav", self.css)
        # embed bar is hidden unless html.embed is set
        self.assertRegex(self.css, r"(?m)^\.embed-bar \{ display: none; \}$")
        self.assertIn("html.embed .embed-bar { display: flex;", self.css)

    def test_embed_layout_single_scroller_and_no_internal_preview_column(self):
        self.assertIn("html.embed .topbar, html.embed .sidebar { display: none !important; }", self.css)
        self.assertRegex(self.css, r"html\.embed \.app \{ height: 100dvh; min-height: 0; display: flex; flex-direction: column; overflow: hidden; \}")
        self.assertRegex(self.css, r"html\.embed \.main \{[^}]*overflow: auto;")
        self.assertIn("html.embed .preview-pane { display: none; }", self.css)
        # embedded content tabs are provided by the context bar, not a second masthead row
        self.assertIn("html.embed .course-tabs { display: none; }", self.css)
        self.assertIn("html.embed .course-head > p.course-intro { display: none; }", self.css)
        self.assertIn("html.embed #chapterHeading { display: none; }", self.css)
        # iframe-internal breakpoints: forms go back to 2 columns at typical embedded widths
        self.assertIn("html.embed .form-grid { grid-template-columns: 1fr 1fr; }", self.css)
        self.assertRegex(self.css, r"@media \(max-width: 460px\) \{\s*html\.embed \.chapter-meta-grid, html\.embed \.form-grid, html\.embed \.res-fields \{ grid-template-columns: 1fr; \}")

    def test_standalone_entry_still_full_shell_and_preview_reversible(self):
        # standalone keeps its own topbar/sidebar and only hides the preview column when unavailable
        self.assertIn("html.no-preview .preview-pane { display: none; }", self.css)
        self.assertIn('id="previewToggle"', self.html)
        self.assertIn("function setPreviewCollapsed(collapsed)", self.js)
        self.assertIn("function syncPreviewChrome()", self.js)
        self.assertIn("document.documentElement.classList.toggle('no-preview', !embed && disabled);", self.js)
        self.assertIn("embed-preview-off", self.js)
        # the old in-pane collapse button stays, but topbar toggle can restore the preview
        self.assertIn("$('#previewToggle')", self.js)
        self.assertIn("setPreviewCollapsed(!S.previewCollapsed)", self.js)

    def test_chapter_meta_collapses_into_details_on_short_embed(self):
        self.assertIn('id="chapterMetaDetails"', self.html)
        self.assertIn('id="chapterMetaTitle"', self.html)
        self.assertRegex(self.js, r"metaDetails\.open = !STUDIO_EMBEDDED \|\| window\.innerHeight >= 660;")
        self.assertIn("#chapterMetaDetails, .chapter-meta-grid", self.js)  # 409 bar anchor stays visible when collapsed
        self.assertIn("position: sticky; top: 0;", self.css)

    def test_existing_embed_bridge_contract_is_preserved(self):
        for needle in ("STUDIO_EMBEDDED", "STUDIO_IN_FRAME", "data.type === 'iterlight-theme'",
                       "iterlight-course-preview", "iterlight-course-offline", "iterlight-ready",
                       "embed-no-preview", "发布统一在 ITERLIGHT Studio 完成"):
            self.assertIn(needle, self.js)
        # publish lock must still come from embed mode or server --disable-publish
        self.assertRegex(self.js, r"function publishLocked\(\) \{\s*return STUDIO_EMBEDDED \|\| Boolean\(S\.overview && S\.overview\.publishDisabled\);\s*\}")
        self.assertIn("async function publishSite()", self.js)
        # exactly one legacy direct publish API call remains; chapter publish/validation keep their endpoints
        self.assertEqual(len(re.findall(r"/api/publish", self.js)), 1)
        self.assertEqual(len(re.findall(r"/api/chapter/publish", self.js)), 1)
        self.assertIn("/api/validate?level=source", self.js)
        self.assertIn("/api/validate?level=${level}", self.js)

    def test_embed_bar_is_wired_to_real_views(self):
        for needle in ("renderEmbedBar()", "embedCourseId()", "[data-embed-tab]", "[data-embed-go]",
                       "embedCourseSelect", "renderCoursesHome()", "switchCourseTab("):
            self.assertIn(needle, self.js)
        # embed home: compact library bar instead of a second page masthead
        self.assertIn('class="library-bar"', self.js)
        # theme tokens/dark mode untouched by this round
        self.assertIn('html[data-theme="dark"]', self.css)
        self.assertIn("--paper: #0b0822;", self.css)
        self.assertIn("--acid: #dfff3f;", self.css)
        # no external font/CDN dependencies introduced
        self.assertNotRegex(self.css + self.html, r"@import|fonts\.googleapis|https?://fonts")

    def test_standalone_no_preview_hides_dead_column_and_topbar_toggle(self):
        # when the legacy entry is launched with --no-preview, the dead column is hidden entirely
        self.assertIn("toggle.hidden = embed || disabled;", self.js)
        self.assertIn("html.no-preview .shell, html.no-preview .app.preview-collapsed .shell { grid-template-columns: 226px minmax(0, 1fr); }", self.css)
        # layout rebalanced: fewer pixels stolen from editor by preview at 1440
        self.assertIn("grid-template-columns: 226px minmax(0, 1fr) minmax(320px, 31vw);", self.css)


if __name__ == "__main__":
    unittest.main(verbosity=2)
