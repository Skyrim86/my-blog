import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const root = new URL('../../..', import.meta.url)
const read = async (rel) => readFile(new URL(rel, root), 'utf8')

test('课程工坊沿用课程工作区四区壳层：协作标签改名，旧 cc 区域与旧深链保留', async () => {
  const html = await read('tools/admin/ui/index.html')
  const collabButton = html.match(/<button[^>]*data-tab="collab"[^>]*>([\s\S]*?)<\/button>/)
  assert.ok(collabButton, '保留 data-tab="collab" 子导航按钮')
  assert.equal(collabButton[1].trim(), '课程工坊')
  assert.doesNotMatch(html, /data-tab="collab"[^>]*>协作与反馈<\/button>/)
  const mainNav = html.slice(html.indexOf('<nav id="tabs"'), html.indexOf('</nav>', html.indexOf('<nav id="tabs"')))
  assert.equal((mainNav.match(/data-workspace="/g) || []).length, 4, '不新增主导航工作区')
  assert.equal((html.match(/data-workspace="/g) || []).length, 8, '原有主导航 + 顶栏上下文分组各四项')
  assert.doesNotMatch(html, /data-tab="workshop"|data-workspace="workshop"/)

  const panel = html.slice(html.indexOf('id="panel-collab"'), html.indexOf('id="panel-knowledge"'))
  assert.ok(panel.length > 0)
  assert.match(panel, /id="cw-app"/)
  assert.match(panel, /<h2[^>]*id="cw-title"[^>]*>课程工坊<\/h2>/)
  assert.ok(panel.indexOf('id="cw-app"') < panel.indexOf('id="cc-course-list"'), '工坊在原有协作反馈之前')
  assert.ok(panel.indexOf('id="cw-app"') < panel.indexOf('id="cc-title"'), '工坊在旧协作记录之前')
  for (const id of [
    'cc-title', 'cc-refresh', 'cc-status', 'cc-course-list', 'cc-course-head',
    'cc-stage', 'cc-artifacts', 'cc-candidates', 'cc-decisions', 'cc-plan',
    'cc-feedback-form', 'cc-kind', 'cc-target', 'cc-target-meta', 'cc-quote',
    'cc-submit', 'cc-form-status', 'cc-history',
  ]) {
    assert.match(panel, new RegExp(`id="${id}"`), `保留旧协作反馈节点：${id}`)
  }
  assert.ok(panel.includes('原有协作与反馈记录'), '旧协作区域有清晰分隔标题')

  const collabCss = html.indexOf('href="/course-collab.css"')
  const workshopCss = html.indexOf('href="/course-workshop.css"')
  assert.ok(collabCss >= 0 && workshopCss > collabCss, 'course-workshop.css 在 course-collab.css 之后')
  const collabJs = html.indexOf('src="/course-collab.js"')
  const workshopJs = html.indexOf('src="/course-workshop.js"')
  const appJs = html.indexOf('src="/app.js"')
  assert.ok(collabJs >= 0 && workshopJs > collabJs && workshopJs < appJs, '课程工坊脚本在旧协作脚本之后、app.js 之前')
  assert.doesNotMatch(html, /<(?:script|link)[^>]+(?:src|href)="https?:\/\//, '管理页不引外部脚本或样式')
})

test('course-collab.activate 只新增工坊激活调用，旧协作加载仍保留', async () => {
  const js = await read('tools/admin/ui/course-collab.js')
  assert.match(js, /window\.CourseWorkshop\?\.activate\?\.\(\)/)
  assert.match(js, /if \(!state\.data && !state\.loading\) void loadOverview\(\)/)
  assert.match(js, /window\.CourseCollab = \{[\s\S]*?activate\(\) \{[\s\S]*?window\.CourseWorkshop\?\.activate\?\.\(\)[\s\S]*?void loadOverview\(\)/)
  assert.match(js, /window\.CourseCollab = \{[\s\S]*?refresh\(\) \{[\s\S]*?_state: state/)
})

test('课程工坊 JS 覆盖真实 API、确认守卫、草稿与安全 DOM 契约', async () => {
  const js = await read('tools/admin/ui/course-workshop.js')
  for (const path of [
    '/api/course-workshop/overview',
    '/api/course-workshop/create',
    '/api/course-workshop/brief',
    '/api/course-workshop/task',
    '/api/course-workshop/task/show',
    '/api/course-workshop/task/template',
    '/api/course-workshop/task/result',
    '/api/course-workshop/task/cancel',
    '/api/course-workshop/decision',
    '/api/course-workshop/batch',
    '/api/course-workshop/issue',
    '/api/course-workshop/issue/from-feedback',
    '/api/course-workshop/issue/update',
    '/api/course-workshop/release',
    '/api/course-workshop/artifact',
    '/api/course-workshop/manuscript',
  ]) {
    assert.ok(js.includes(path), `缺少真实 API 路径：${path}`)
  }
  for (const needle of [
    "'Content-Type': 'application/json'",
    "'X-Admin-Request': '1'",
    "cache: 'no-store'",
    'sessionStorage',
    'requestId',
    'window.CourseWorkshop =',
    'activate,',
    'refresh,',
    '_state: state',
    'window.confirm(',
    "confirm: 'PUBLISH_TO_BLOG'",
    'COURSE_LOOKALIKE_EXISTS',
    'allowSimilar',
    'details?.matches',
    'FileReader',
    'navigator.clipboard.writeText',
    "execCommand('copy')",
    'encodeURIComponent',
    'target: \'_blank\'',
    "rel: 'noopener noreferrer'",
    'data-cw-draft',
  ]) {
    assert.ok(js.includes(needle), `课程工坊 JS 缺少契约：${needle}`)
  }

  // 发布确认必须由输入精确驱动，点击时还要再次校验并经过 window.confirm，绝不能自动提交。
  assert.match(js, /if \(publishConfirm\.value !== 'PUBLISH_TO_BLOG'\)/)
  assert.match(js, /window\.confirm\(/)
  const publishBlock = js.slice(js.indexOf('async function publishCourse'), js.indexOf('async function prepareRelease'))
  assert.match(publishBlock, /window\.confirm\(/)
  assert.match(publishBlock, /confirm: 'PUBLISH_TO_BLOG'/)
  assert.ok(publishBlock.indexOf('window.confirm(') < publishBlock.indexOf('confirm: \'PUBLISH_TO_BLOG\''), '先确认再发送确认值')

  // 同名课程不能被自动绕过：必须拿到 409 的 matches，并由显式复选框控制 allowSimilar。
  assert.match(js, /if \(err\.code === 'COURSE_LOOKALIKE_EXISTS'/)
  assert.match(js, /allowSimilar: true/)
  assert.match(js, /state\.lookalike && \$\('cw-create-ack'\)\?\.checked/)

  for (const label of [
    '课程工坊', '新建课程', '我已核对既有记录，确需另建独立课程', '保存需求',
    '生成来源调研任务', '选择为主来源', '确认选择此候选', '生成来源归档与权利登记任务',
    '生成计划任务', '确认计划', '生成代表样章任务', '复制提示词', '导出任务包',
    '查看回填模板', '取消任务', '查看正文', '查看产物/预览', '生成阶段任务',
    '载入模板', '校验并回填真实结果', '创建制作批次', '生成批次正文任务',
    '生成章审任务', '生成批次终审任务', '生成整书审阅任务', '生成修订任务',
    '提交复验并关闭', '重开问题', '转为问题', '登记开放问题', 'HTML 预览',
    'PDF 预览', '下载源包', '生成预览/构建任务', '生成发布核验任务',
    '隔离发布预检', '正式发布到 Blog 并推送', '保留已有公开正文（仅显式身份映射更新）',
    '目标已变化/历史证据', '仅生成提示词，不自动写正文',
  ]) {
    assert.ok(js.includes(label), `缺少用户可见入口/说明：${label}`)
  }

  for (const kind of [
    'source_research', 'source_intake', 'plan_draft', 'sample_chapters', 'batch_manuscript',
    'chapter_review', 'batch_review', 'full_book_review', 'revision', 'preview_build', 'publish_verify',
  ]) {
    assert.ok(js.includes(`${kind}:`), `缺少任务类型：${kind}`)
  }

  assert.doesNotMatch(js, /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|document\.write|\beval\(|new Function\b/)
  assert.doesNotMatch(js, /\/api\/publish\b|\/api\/theme\b|\/api\/art\//, '工坊不能绕过 release 接口触发其他发布路径')
  assert.match(js, /placeholder: '输入 PUBLISH_TO_BLOG 以确认'/)
  assert.match(js, /placeholder: 'docs\/course-collection\/reviews\/<reader>-3\.0\/<reader>-3\.0\.yaml'/)
  assert.match(js, /请选择 2–4 个单元|2–4 个单元/)
  assert.match(js, /本批.*不等于|不代表整书|不批准正文|不把批次当审批/)
})

test('课程工坊样式自包含在 #cw-app 内：令牌、响应式 760/390、长文本与无障碍', async () => {
  const css = await read('tools/admin/ui/course-workshop.css')
  for (const needle of [
    '#cw-app', 'var(--ink)', 'var(--accent)', 'var(--card)', 'var(--border)', 'var(--muted)',
    '.cw-layout', '.cw-step', '.cw-grid', '.cw-btn', '.cw-badge', '.cw-danger-zone',
    'min-width: 0', 'overflow-wrap: anywhere', ':focus-visible',
    '@media (max-width: 760px)', '@media (max-width: 390px)',
    'prefers-reduced-motion: reduce',
  ]) {
    assert.ok(css.includes(needle), `课程工坊 CSS 缺少：${needle}`)
  }
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:|fonts\.googleapis|@font-face/)
  // 除 #cw-app 子树与 @media / @keyframes 外壳外，不向旧 cc-* 或 Studio 壳层泄漏规则。
  const uncommentedCss = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const splitSelectors = (selectorText) => {
    const selectors = []
    let depth = 0
    let current = ''
    for (const char of selectorText) {
      if (char === '(') depth += 1
      if (char === ')') depth = Math.max(0, depth - 1)
      if (char === ',' && depth === 0) {
        selectors.push(current)
        current = ''
      } else {
        current += char
      }
    }
    selectors.push(current)
    return selectors
  }
  const selectors = [...uncommentedCss.matchAll(/(^|\})\s*([^@{}][^{}]*)\{/g)]
    .flatMap((match) => splitSelectors(match[2]))
    .map((selector) => selector.trim())
    .filter((selector) => selector && !selector.startsWith('@'))
  assert.ok(selectors.length > 10)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('#cw-app'), `选择器必须限定在 #cw-app：${selector}`)
  }
})
