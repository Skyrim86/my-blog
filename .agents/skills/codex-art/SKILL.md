---
name: codex-art
description: "Use when 需要借助用户已登录的官方 Codex CLI（ChatGPT 方案额度）内置 image_gen 生成或修改图像并回收原图：编写 request.json、dry-run 预演、运行并核验收据，失败时按边界人工交接。不用于官方 OpenAI Images API（studio_generate / OPENAI_API_KEY）、旧 Image Studio 私有接口、或普通网页图片压缩处理。"
license: MIT
metadata:
  version: "1.0.0"
  updated: "2026-12-22"
  platforms: [windows, linux, macos]
---

# Codex 内置生图协作（codex-art）

`tools/art/codex-art.mjs` 把一份请求交给官方 Codex CLI，让 Codex 用**内置 `image_gen`**（ChatGPT 登录与方案额度）生成图像；随后从 `%USERPROFILE%\.codex\generated_images`（或 `$CODEX_HOME/generated_images`）里只挑本次新产生的 PNG 原图，复制到输出目录并写 `receipt.json`。它**不读取/复制任何登录凭据或 token，不调用任何 Images API，不自动重试**。

## 何时用 / 不用

- 用：用户同意使用其 ChatGPT 方案里的 Codex 生图额度；任务是一段自然语言美术 brief 加参考图，不需要逐参数控制。
- 不用：需要指定图像模型、质量、seed、mask、精确尺寸或一次多张；或用户只授权了按量计费的 API key 路径。那些能力属于独立的官方 Images API adapter（`studio_generate`，需要 `OPENAI_API_KEY` 与明确的费用确认），不在本工具内。

## 前置检查（只读，不碰令牌）

```powershell
codex --version
codex login status          # 期望 "Logged in using ChatGPT"
codex features list | Select-String image_generation   # 期望 image_generation ... true
```

未登录时请用户本人按官方流程运行 `codex login --device-auth`；不要读取、打印或复制 `auth.json`/token，不要配置 API key 绕过。`image_generation` 不可用时停手并如实记录。

## 请求文件 request.json

相对路径**按 request.json 所在目录解析**；`outputDir` 必须是一次请求一个新目录（已有 `receipt.json` 或别人的 `request.json` 会被拒绝）。

```json
{
  "title": "探索样张 01 · 折页与透镜（未定稿）",
  "promptFile": "prompt.md",
  "references": ["refs/ref-mio-identity.png"],
  "outputDir": "../out/neo-cubism-sample-01",
  "model": "gpt-6-astra"
}
```

- 必填：`title`、`outputDir`；提示词三选一：`prompt`、`brief`、`promptFile`（长美术 brief 用 `promptFile`，UTF-8 全文经 stdin 送入，不占 argv）。
- `references`：0–8 张图片（PNG/JPEG/GIF/WebP），按顺序用 `-i` 附加为参考图。
- `model`（可选）：传给 `codex exec -m` 的 **Codex Agent 模型**，不是图像生成模型；内置 `image_gen` 的图像模型、质量、seed、mask、输出张数不可由本工具指定。历史成功命令用过 `gpt-6-astra`，模型可用性以当前 CLI/账号为准。
- `timeoutMs`（可选，默认 `900000`，范围 10 000–3 600 000）。
- brief 写清：用途、身份参考要保留哪些核心特征、全新构图、可改变/必须保留元素、禁止项、“只生成一张”。脚本自动加一段指令：只用官方内置 `image_gen`，不用 CLI/API 兜底、不要 `OPENAI_API_KEY`、不写/不改文件。

## 运行（在 `my-blog/` 仓库根；从工作区根则用 `my-blog/tools/art/codex-art.mjs`）

```powershell
# 1) 预演：校验输入并打印完整提示词与拟执行 argv；不启动 Codex、不写文件
node tools/art/codex-art.mjs --request <request.json> --dry-run

# 2) 实际生成（消耗用户 ChatGPT 方案额度；先取得用户许可）
node tools/art/codex-art.mjs --request <request.json>

# 可选：显式指定 CLI（否则依次尝试 CODEX_BIN、已知安装路径、PATH）
node tools/art/codex-art.mjs --request <request.json> --codex "C:\path\to\codex.exe"
```

退出码：`0` 成功；`1` Codex 非零退出、超时或没有新 PNG（仍写 `receipt.json`）；`2` 请求/用法无效（不启动 Codex）。同一次请求不会自动重跑。

## 输出目录

`prompt.md`（送入 stdin 的完整提示词）、`request.json`（规范化归档；若输入就在该位置则不重写）、`codex.stdout.log`、`codex.stderr.log`、`last-message.md`（`-o` 输出，失败时可能不存在）、`<原名>.png`（**原始字节**，不转码）、`receipt.json`（`status`/`error`/`exitCode`、`codex.version`/`sessionId`/`args`/`modelFlag`、`prompt`/`references` 的 `sha256` 与尺寸、`files[]` 的 `bytes/sha256/width/height/sourcePath`、`startedAt/finishedAt/durationMs`、`ignored`/`warnings`）。

发现规则：启动前对 `generated_images` 做 PNG 路径快照；只考虑**不在快照中、mtime 不早于开始时间、PNG 头合法**的文件。若从 Codex banner 解析出 `session id` 且该会话目录有新 PNG，只取该会话的；其他并发会话的新图只记入 `ignored`。

## 验收与失败交接

1. 看 `receipt.json`：`status === "ok"`、`exitCode === 0`、`primary` 与 `files[]` 非空。**再用能读图的工具逐张查看实际像素**评估画面，不能只凭退出码或 Codex 的文字自述验收。
2. 失败先读 `receipt.error` 与 `codex.stderr.log`，区分未登录/额度/模型不可用/超时/没出图。不要自动重试（可能重复消耗额度）；把原因报告给用户，由其决定是否再发一次新请求。
3. 退出码 0 却没有新 PNG 时：确认 `receipt.generatedImagesDir` 是否正确；查看 `last-message.md` 里 Codex 报告的实际路径；请用户检查对应会话目录。人工交接：用户在 Codex 官方界面/CLI 用同一 brief 生成，把原图另存到工作区并在记录中写下路径、宽高、sha256、会话与时间；不要从会话日志抓取令牌，也不要改用旧 Image Studio 私有 OAuth/订阅接口。
4. 不承诺内置路径能控制图像模型、质量档、seed、mask、固定张数或严格分辨率；产物以实际 PNG 头与像素审阅为准。
