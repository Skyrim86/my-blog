# Vendored: @openmarkdown-dev/editor 0.2.2 browser build

This directory is the only third-party runtime this evaluation recommends shipping for
Course Studio's source-preserving live preview.

| File | Provenance |
| --- | --- |
| `openmarkdown-editor.browser.js` | Copied verbatim from `node_modules/@openmarkdown-dev/editor/dist/browser.js` of `@openmarkdown-dev/editor@0.2.2` (MIT). It is the package's single-file ES module browser build (CodeMirror 6 + Temml; no Mermaid). |
| `LICENSE` | Copied verbatim from `node_modules/@openmarkdown-dev/editor/LICENSE` (MIT). |

SHA-256 of `openmarkdown-editor.browser.js`:

```text
a0d16ca8d254d9ca40b9fc83e8b1f75246e3d9057654a67cc12757af1a63d117
```

The bundle's own header lists the versions and licences of every bundled dependency
(CodeMirror/Lezer packages, `crelt`, `style-mod`, `w3c-keyname`, `@marijn/find-cluster-break`,
`temml`). All are MIT. No `katex` or `mermaid` code is in this browser build.

## Minimal host page

```html
<div id="course-editor" style="height: 620px"></div>
<script type="module">
  import {
    createEditorState, mountEditor, openMarkdownText, saveMarkdownText,
  } from './vendor/openmarkdown/openmarkdown-editor.browser.js';

  let baseline = openMarkdownText(originalMarkdown);   // string host
  const editor = mountEditor(
    document.getElementById('course-editor'),
    createEditorState({
      doc: baseline.text,
      mode: 'live',                 // 'live' | 'source' | 'reading'
      height: 'fill',               // parent must have a height; or 'auto'
      host: {
        onChange(doc, isUserEdit) { /* mark dirty; do not autosave */ },
        resolveImage(src) { return new URL(src, courseRootUrl).href; },
      },
    }),
  );

  const current = editor.getDoc();            // the Markdown source is the value
  editor.setMode('source');                    // live -> source -> reading preserve the doc
  editor.setMode('reading');
  editor.setMode('live');

  const next = saveMarkdownText(current, baseline); // keeps BOM / dominant line ending
  // Baseline for the next save: baseline = openMarkdownText(next);
  // Destroy when leaving the page: editor.destroy();
</script>
```

For a byte host use `openMarkdownFile(bytes)` / `saveMarkdownFile(doc, file)` instead.
See `harness/openmarkdown.html` for the working evaluation harness and `README.md` at the
evaluation root for the complete integration contract and mandatory save guards.

Source: <https://github.com/OpenMarkdown-dev/OpenMarkdown-editor> · npm package
`@openmarkdown-dev/editor@0.2.2` (published 2026-12-14).
