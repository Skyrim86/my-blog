// 收藏库（/collection/）的卡片墙：三排筛选 + 格子升级成按钮 + 点开三维弹层。
//
// 与其它脚本同一套接线：清单由模板经 `data-deck` 以 JSON 传进来（每张卡的图 URL、名字、系列、
// 工艺、**档位**、等级、等级中文名、主色、出处），文案走 data-*（JS 调不到 i18n）——
// 都在 `.deck-wall` 那个容器上，所以这支脚本不需要自己的 data-*。
//
// 十一条刻意的取舍：
//
//   1. **筛选项是现算的**，模板里不写三排按钮：清单里已经有 series / style / styleTier /
//      rankLabel，数一遍就有了 —— 加一张新系列的卡，筛选条自己多一项，不必回头改模板、也不会
//      出现「筛选条里挂了零张的项」（写死的清单会）。
//
//   2. **没有 JS 时不留点不动的控件**：格子由模板渲染成 <div>（静态卡册：57 张卡与名字都在），
//      这里才把它们换成 <button> 并插筛选条 —— 与首页卡片组「按钮由脚本注入」同一条口径。
//      换不成按钮的两种情况（卡片墙脚本先跑、或 home-deck.js 没加载）下**只插筛选条**：
//      筛还是能筛，只是点不开弹层（见下面 upgrade 的判据）。
//
//   3. **过滤用类名不用 [hidden]**：网格是 display:grid，[hidden] 的 display:none 会被它压过去
//      （踩过，见 16-list-tools.js 的注释与 docs/traps.md）。
//
//   4. **同一排之内是 OR、排与排之间是 AND**（2026-09-21 由「每排单选」改成多选）：三个维度
//      一起收窄才有用（「绫华的 · 玻璃或冰裂 · 秘藏以上」），而同一排里只允许选一项在本页是
//      真不够用 —— 系列那排 5 项、工艺 12 项，想比较「绫华那批和艾米莉亚那批」得来回点两次，
//      没法一起看。代价是多一层状态（一排里可以同时亮着几颗），取消的方式就是**再点一次那颗
//      chip**（选中的 chip 永远可点，见 apply 里那条不变量）。
//
//   5. **工艺那 12 项按普通/进阶分两组**，分组键是清单里的 `styleTier`（哪一种是哪一档的
//      **唯一事实源**在 layouts/_partials/deck-manifest.html 的 $styleTier 表，这里只是读它）。
//      档位是**分类口径**、不驱动卡面（边框归等级，见 21-card-deck.css 的「边框」一节）。
//      组标签本身是颗按钮：按一下把这一档**当前够得着的**工艺一次选中 / 取消 —— 十二项挨个点
//      太费事，而「够不着」的那些（在其它两排的当前组合下是 0 张）本来就置灰点不动。
//
//   6. **计数是实时的，0 张的项置灰点不动**：每颗 chip 上的数字按**其它两排**的当前选择重算
//      （不算自己这一排 —— 同排是 OR，自己这排的选择不会把自己排除掉），所以选了「绫华」之后
//      工艺那些数跟着变小；0 张的项直接 disabled，点不出空网格。两个副产品：
//        · 原本排头那颗「全部 63」撤掉了（它说的信息结果行已经写了），三排各少一颗噪声 chip；
//        · `deck-empty` 那句提示几乎成了兜底 —— 每次选择都是往 OR 里「加」一项，结果只会变多，
//          唯一能造出空结果的路径不存在（要留一个会把结果收窄的维度才会，见 i18n 那条注释）。
//
//   7. **不动焦点**：筛完焦点留在那颗 chip 上，接着按 Tab 会走到剩下的卡上；结果张数写进一个
//      role="status" 的节点播报（读屏用户看不到网格变短了）。置灰的 chip 用原生 disabled，
//      因此**退出 tab 序列**（键盘用户不会一路撞过 9 颗点不动的项）—— 这要求「可点的 chip 不会
//      因为自己这一下变成 disabled」，那条不变量在 apply 里写着。
//
//   8. **等级的显示口径是 rankWall，不是 rank**（2026-09-21 晚加）：隐藏档「奇迹」在显形前
//      借「收藏」的名字出现（清单里两个字段，理由写在 deck-manifest.html）。所以这里读数值一律
//      走 `field`（见 specOf/it[spec.field || spec.key]）—— `data-facet` 仍叫 `rank`，
//      对外契约不变；显形之后收 `deck:reveal` 事件，把那一格的名字行换回真名。
//
//   9. **键盘是网格漫游，不是 63 次 Tab**（2026-09-21 晚加）：roving tabindex —— 整面墙只有
//      一格在 tab 序列里，进墙之后用方向键走（← → 上下按当前列数算，Home/End 到首尾）。
//      列数**按几何现算**（数第一行有几格），不写死在 JS 里：网格是 auto-fill，列数随视口变，
//      写死的那个数在别的宽度上就是错的。分组视图下顺序按 `order` 走，见 navList()。
//
//   10. **筛选状态进 URL**（`?series=绫华&style=gold&rank=legend`，2026-09-21 晚加）：
//      筛完的墙能分享、能刷新。用 replaceState 而不是 pushState —— 每点一颗 chip 都塞一条历史，
//      后退键就废了。深链（`#deck-07`）同理，两者互不干扰（查询串管筛选、hash 管「打开哪一张」）。
//
//   11. **「抽卡」只从当前筛出来的那些里抽**（2026-09-21 晚加；2026-09-27 起口径是等级加权 +
//      软保底，见 gachaPick）：先筛「绫华的 · 烫金箔」再抽，抽出来的必然在眼前这批里 ——
//      否则那颗按钮与筛选条会互相打脸，抽到一张看不见的卡。
(function () {
  'use strict';

  var wall = document.querySelector('.deck-wall');
  if (!wall) return;
  var grid = wall.querySelector('.deck-wall-grid');
  if (!grid) return;

  var items;
  try {
    items = JSON.parse(wall.dataset.deck || '[]');
  } catch (e) {
    return;
  }
  if (!items.length) return;

  var tiles = Array.prototype.slice.call(grid.querySelectorAll('.deck-tile'));
  // 格子数必须与清单一一对应：不对应说明模板与清单脱节了，这时**什么都不做**（静态卡册还能看），
  // 而不是按位置硬配 —— 配错了就是「点开木刀看到墨羽」，而那种错没人会立刻发现。
  if (tiles.length !== items.length) {
    console.warn('[deck-wall] 格子数（' + tiles.length + '）与清单（' + items.length + '）不一致，筛选与弹层都不挂');
    return;
  }

  // 清单里缺 rankWall / rankWallLabel 时的兜底：
  // 少了它们，隐藏档会以「奇迹」出现在墙上（旧清单 + 新脚本的混合态）。宁可退回显形前的口径。
  items.forEach(function (it) {
    if (!it.rankWall) it.rankWall = it.rank || 'collector';
    if (!it.rankWallLabel) it.rankWallLabel = it.rankLabel || it.rankWall;
  });

  /* ---------- 探索进度（2026-09-25）----------
     数据由 home-deck.js 写（打开弹层 = 看过、翻到背面 = 看过卡背），这一页**只读与画**。
     键是卡的 id（清单里 image 去扩展名），不是下标 —— 理由见 deck-manifest.html 那段：
     清单中间插一张卡，后面每一张的下标都会挪，进度就会串到别人身上。
     两个去处：结果行下面那一条「已探 n / 57」，以及每个格子角上的一个小点。 */
  var SEEN_KEY = 'deck:seen';
  function loadSeen() {
    try { return JSON.parse(window.localStorage.getItem(SEEN_KEY)) || {}; }
    catch (e) { return {}; }   // 隐私模式下 localStorage 会抛：进度静默失效，不影响别的
  }
  var seen = loadSeen();
  const shelf = document.querySelector('.album-shelf');
  const content = document.querySelector('.album-content');
  const params = new URLSearchParams(location.search);
  const wallView = ['view','series','style','rank','group','q','book','page'].some(key => params.has(key))
    || /^#deck-/.test(location.hash);
  if (shelf && content && !wallView) {
    function updateAlbums() {
      seen = loadSeen();
      for (const link of shelf.querySelectorAll('[data-album]')) {
        const cards = items.filter(card => card.series === link.dataset.album);
        const count = cards.filter(card => seenOf(card)).length;
        link.querySelector('small').textContent = count ? '已看 ' + count + ' / ' + cards.length : cards.length + ' 张';
      }
    }
    updateAlbums();
    window.addEventListener('pageshow', updateAlbums);
    window.addEventListener('storage', updateAlbums);
    content.hidden = true;
    shelf.hidden = false;
    return;
  }
  if (content) content.querySelector('.album-back').hidden = false;
  // 上一次抽卡抽到的那张卡的 id（只有本次会话有意义 → 不落 localStorage）：
  // 连点两次同一张看着像按钮坏了，所以它在权重上被压一档（见 gachaPick）。
  var lastDraw = '';
  var query = '';        // 搜索词（小写，空 = 不筛）
  var book = false;      // 卡册视图：3 列 × 每页 9 张（一整跨页），别的不占格也不参与键盘漫游
  var bookPage = 1;
  /* 平铺一页 12 张（2026-09-25 用户口径：「一次最多展示 12 张，多的要切换下一页」）。
     卡册视图照旧 3×3 = 9 张 —— 那是「一整跨页」的形态，9 本身也满足「最多 12」。
     两个数都留在这里，别散到调用点去。 */
  var PER_PAGE = 12;
  var PER_PAGE_BOOK = 9;
  function pageSize() { return book ? PER_PAGE_BOOK : PER_PAGE; }
  function seenOf(it) { return (it && it.id ? seen[it.id] : 0) | 0; }
  function seenTotal() {
    var n = 0;
    items.forEach(function (it) { if (seenOf(it)) n++; });
    return n;
  }

  function attr(key, fallback) {
    return wall.dataset[key] || fallback || '';
  }
  function itemOf(tile) {
    return items[parseInt(tile.getAttribute('data-i'), 10)] || {};
  }

  /* ---------- 筛选项：从清单现算 ---------- */

  // 等级按**稀有度**排（收藏 → 珍稀 → 史诗 → 秘藏 → 传世 → 奇迹）：这是它们的本义顺序，
  // 与张数多少无关。系列与工艺按张数从多到少 —— 找卡时的实际用法（「绫华那批里挑一张」）
  // 就是从大的开始。
  // 六档与 i18n 的 deckRank*、card-3d.js 的 RANK_3D、check-deck.mjs 的 RANKS 是同一份清单 ——
  // 少写一档的表现是那一档在筛选条里**排到最后**（顺序表里查不到就按首次出现排），页面上不报
  // 任何错，只能靠人看出顺序不对。
  var RANK_ORDER = ['collector', 'rare', 'epic', 'arcane', 'legend', 'miracle'];

  // 工艺两档的代码名与**呈现顺序**（组标签的中文名走 data-*）。这两个键必须与
  // deck-manifest.html 的 $styleTier 表对得上 —— 对不上时分组整片塌成一组（所有工艺挤进
  // 「查不到档位」那一组、且没有标签），页面上不报错，所以 check-deck.mjs 有一条守卫核它。
  var TIER_ORDER = ['basic', 'advanced'];
  var TIER_NAME = {
    basic: attr('tierBasic', '普通'),
    advanced: attr('tierAdvanced', '进阶'),
  };

  // `field` = 这个维度**在清单里读哪个字段**（与 data-facet 用的 key 分开，见文件头第 8 条）。
  var FACETS = [
    { key: 'series', label: attr('bySeries') },
    { key: 'style', label: attr('byStyle'), group: 'styleTier', groups: TIER_ORDER },
    { key: 'rank', field: 'rankWall', label: attr('byRank'), order: RANK_ORDER },
  ];

  function valOf(it, spec) {
    return it[spec.field || spec.key];
  }

  // 某个取值属于哪一档（分组维度才用）。
  function tierOf(spec, value) {
    for (var n = 0; n < items.length; n++) {
      if (valOf(items[n], spec) === value) return items[n][spec.group] || '';
    }
    return '';
  }

  function facetValues(spec) {
    var counts = {};
    var keys = [];
    items.forEach(function (it) {
      var k = valOf(it, spec);
      if (!k) return;
      if (!(k in counts)) {
        counts[k] = 0;
        keys.push(k);
      }
      counts[k]++;
    });
    var first = {};
    keys.forEach(function (k, n) { first[k] = n; });
    keys.sort(function (a, b) {
      if (spec.order) return spec.order.indexOf(a) - spec.order.indexOf(b);
      if (spec.group) {
        // 档位表里查不到的（清单漏写 styleTier）排到**最后**，而不是混进第一组 —— 漏项要看得见
        var ga = spec.groups.indexOf(tierOf(spec, a));
        var gb = spec.groups.indexOf(tierOf(spec, b));
        if (ga < 0) ga = spec.groups.length;
        if (gb < 0) gb = spec.groups.length;
        if (ga !== gb) return ga - gb;
      }
      return counts[b] - counts[a] || first[a] - first[b];
    });
    return { keys: keys, counts: counts };
  }

  // 工艺与等级显示中文名（清单里每条都带了 styleLabel / rankWallLabel），系列名本身就是中文。
  function nameOf(key, value) {
    if (key === 'style') return 'styleLabel';
    if (key === 'rank') return 'rankWallLabel';
    return null;
  }
  function displayName(spec, value) {
    var field = nameOf(spec.key, value);
    if (!field) return value;
    for (var n = 0; n < items.length; n++) {
      if (valOf(items[n], spec) === value) return items[n][field] || value;
    }
    return value;
  }

  // 阶序数字（2026-09-25）：等级那一排专用。清单里每条都带 rankWallNo（见 deck-manifest.html
  // 那条注释：罗马数字不进 i18n、也不上卡正面）—— 「只靠色相排高低」对色盲不友好，数字是
  // 第二条通道。取法与 displayName 同构，免得两处各写一遍「哪条属于哪档」的搜索。
  function numeralOf(spec, value) {
    for (var n = 0; n < items.length; n++) {
      if (valOf(items[n], spec) === value) return items[n].rankWallNo || '';
    }
    return '';
  }

  // 某一档里都有哪些取值，**按筛选条里的显示顺序**（组内按张数从多到少）——
  // 与 chip 的实际顺序一致，整档选中/取消时不会与看到的对不上。
  function tierValues(spec, tier) {
    var out = [];
    items.forEach(function (it) {
      var v = valOf(it, spec);
      if (v && tierOf(spec, v) === tier && out.indexOf(v) < 0) out.push(v);
    });
    var order = facetValues(spec).keys;
    return out.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
  }

  /* ---------- 状态与判定 ---------- */

  var state = {};    // 每个维度一个**数组**（多选）：state.series = ['绫华', '艾米莉亚']
  var facets = [];   // 真正渲染出来的维度（只有一种取值的那一排不渲染）
  var chips = [];    // {spec, value, btn, count}
  var tiers = [];    // {spec, tier, btn}
  var grouped = false;   // 分组视图（按系列）是否开着

  // 一张卡是否通过筛选。`skipKey` 那一个维度跳过 —— 统计某颗 chip 上的数字时用（同排是 OR）。
  // 搜索命中的字段：名字、系列、工艺、等级、作品、角色、**出处**（credit，2026-09-26 拍板拉进
  // 索引 —— 按作者/来源找卡是真实浏览行为，credit 字段独特、误命中低）。日期不再存在（「收录
  // 日期」整链已于 2026-09-25 删掉），所以这里天然没有日期可搜。
  function searchText(it) {
    return [it.label, it.series, it.styleLabel, it.rankLabel, it.work, it.role, it.credit]
      .filter(Boolean).join(' ').toLowerCase();
  }

  function matches(it, skipKey) {
    if (query && searchText(it).indexOf(query) < 0) return false;
    return facets.every(function (spec) {
      if (spec.key === skipKey) return true;
      var sel = state[spec.key];
      return !sel.length || sel.indexOf(valOf(it, spec)) >= 0;
    });
  }

  function countOf(spec, value) {
    var n = 0;
    for (var i = 0; i < items.length; i++) {
      if (valOf(items[i], spec) === value && matches(items[i], spec.key)) n++;
    }
    return n;
  }

  function selectFacet(spec) { return state[spec.key]; }

  function toggle(spec, value) {
    bookPage = 1;
    var sel = selectFacet(spec);
    var n = sel.indexOf(value);
    if (n >= 0) sel.splice(n, 1);
    else sel.push(value);
  }

  // 组标签：整档选中 / 整档取消。**只收「够得着的」**（在其它两排的当前组合下张数 > 0，
  // 或者本来就选着）—— 否则会一次点亮几颗 0 张的 chip，看着像坏了。
  function toggleTier(spec, tier) {
    bookPage = 1;
    var sel = selectFacet(spec);
    var vals = tierValues(spec, tier);
    var reach = vals.filter(function (v) {
      return sel.indexOf(v) >= 0 || countOf(spec, v) > 0;
    });
    var all = reach.length > 0 && reach.every(function (v) { return sel.indexOf(v) >= 0; });
    if (all) {
      state[spec.key] = sel.filter(function (v) { return vals.indexOf(v) < 0; });
    } else {
      reach.forEach(function (v) { if (sel.indexOf(v) < 0) sel.push(v); });
    }
  }

  function specBy(key) {
    return facets.filter(function (spec) { return spec.key === key; })[0];
  }

  /* ---------- 界面 ---------- */

  var bar = document.createElement('div');
  bar.className = 'deck-filters';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', attr('filterLabel'));

  /* 搜索行（2026-09-25）：放最前面 —— 它是「先缩小范围」的那一步，chip 是「按维度挑」。
     输入即筛（57 张不需要防抖），并写进地址栏（`?q=`），于是搜出来的那一页也能分享。
     用 type=search 而不是 text：手机键盘给「搜索」键、浏览器自带清除叉。 */
  var searchRow = document.createElement('div');
  searchRow.className = 'deck-filter-row deck-search-row';
  var searchCap = document.createElement('span');
  searchCap.className = 'deck-filter-name';
  searchCap.textContent = attr('search', '搜索');
  var searchBox = document.createElement('input');
  searchBox.type = 'search';
  searchBox.className = 'deck-search';
  searchBox.id = 'deck-search';
  searchBox.placeholder = attr('searchHint', '搜名字 / 作品 / 角色');
  searchBox.setAttribute('aria-label', attr('search', '搜索'));
  searchCap.setAttribute('for', 'deck-search');
  searchRow.appendChild(searchCap);
  searchRow.appendChild(searchBox);
  bar.appendChild(searchRow);
  searchBox.addEventListener('input', function () {
    query = searchBox.value.trim().toLowerCase();
    bookPage = 1;
    apply();
    syncURL();
  });

  /* chip 那几排**默认收起**（2026-09-25）。它们是这一块最高的一坨：实测 390×844 下约 305px、
     1440×1000 下约 90px，而这一页最上面还有页头与说明段 —— 第一格卡因此被推到 1013（窄屏）/
     715（桌面）。折起来之后窄屏第一格回到 ~708。
     **搜索框与结果行不折**：前者是「先缩小范围」那一步，后者是张数 / 卡册 / 分组 / 抽卡这些
     视图控件 —— 把它们藏起来省下的高度不值那一次点击。
     折叠状态用**类名**不用 [hidden]：作者样式里 `.deck-facets` 有 display，[hidden] 会被它压过去
     （同一个坑在卡片组那边踩过，见 docs/features.md ⑫）。 */
  var facetsWrap = document.createElement('div');
  facetsWrap.className = 'deck-facets';
  facetsWrap.id = 'deck-facets';
  var facetToggle = document.createElement('button');
  facetToggle.type = 'button';
  facetToggle.className = 'deck-facets-toggle';
  facetToggle.setAttribute('aria-controls', 'deck-facets');
  facetToggle.setAttribute('aria-expanded', 'false');
  var facetToggleText = document.createElement('span');
  facetToggleText.textContent = attr('facetsToggle', '筛选');
  var facetToggleCount = document.createElement('span');
  facetToggleCount.className = 'deck-facets-count';
  facetToggle.appendChild(facetToggleText);
  facetToggle.appendChild(facetToggleCount);
  searchRow.appendChild(facetToggle);
  bar.classList.add('is-facets-collapsed');
  bar.appendChild(facetsWrap);
  function setFacetsOpen(open) {
    bar.classList.toggle('is-facets-collapsed', !open);
    facetToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function facetsOpen() { return !bar.classList.contains('is-facets-collapsed'); }
  facetToggle.addEventListener('click', function () { setFacetsOpen(!facetsOpen()); });

  var rankBar = [];   // 等级那条比例条的分段（{value, seg}）；顺序 = chip 的顺序

  FACETS.forEach(function (spec) {
    var values = facetValues(spec);
    if (values.keys.length < 2) return;      // 只有一种取值时这一排没有意义（全选 = 不筛）
    state[spec.key] = [];
    facets.push(spec);

    var row = document.createElement('div');
    row.className = 'deck-filter-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', spec.label);

    var caption = document.createElement('span');
    caption.className = 'deck-filter-name';
    caption.textContent = spec.label;
    row.appendChild(caption);

    // 分组的维度（工艺）先把取值按档位切成几组，每组一个可点的组标签 + 一串 chip；
    // 不分组的维度就是一个没有标签的组 —— 两种走下面同一段渲染，不必写两遍。
    var groups = [{ key: '', label: '', values: values.keys }];
    if (spec.group) {
      groups = spec.groups.map(function (tier) {
        return { key: tier, label: TIER_NAME[tier] || tier, values: [] };
      });
      groups.push({ key: '', label: '', values: [] });   // 档位表里查不到的落这里（清单漏写时）
      values.keys.forEach(function (v) {
        var at = spec.groups.indexOf(tierOf(spec, v));
        groups[at < 0 ? groups.length - 1 : at].values.push(v);
      });
    }

    var host = row;
    if (spec.group) {
      host = document.createElement('div');
      host.className = 'deck-filter-groups';
      row.appendChild(host);
    }

    groups.forEach(function (g) {
      if (!g.values.length) return;            // 空档不渲染（含「查不到档位」那一组）
      var box = document.createElement('div');
      box.className = 'deck-filter-group';
      if (g.label) {
        // 组标签是**控件**（整档选中/取消），所以它同时是这一组的 aria-label ——
        // 读屏用户听到的是「普通, 分组」+「普通工艺：选中或取消这一档工艺, 切换按钮」。
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', g.label);
        var t = document.createElement('button');
        t.type = 'button';
        t.className = 'deck-filter-tier';
        t.setAttribute('data-facet', spec.key);
        t.setAttribute('data-tier', g.key);
        t.setAttribute('aria-pressed', 'false');
        t.setAttribute('aria-label', attr('tierHint', '{tier}').replace('{tier}', g.label));
        t.textContent = g.label;
        box.appendChild(t);
        tiers.push({ spec: spec, tier: g.key, btn: t });
      }
      g.values.forEach(function (value) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'deck-chip';
        // 等级那颗 chip 借卡面自己的等级类：徽章的形状、大小、材质色**全部**从
        // `.home-card-rank--<档>` 那组令牌来（与卡面是同一份定义，不是另抄一套配色）。
        if (spec.key === 'rank') {
          b.className += ' deck-chip--rank home-card-rank--' + value;
          var badge = document.createElement('span');
          badge.className = 'deck-chip-mark';
          badge.setAttribute('aria-hidden', 'true');
          b.appendChild(badge);
        }
        b.setAttribute('data-facet', spec.key);
        b.setAttribute('data-value', value);
        b.setAttribute('aria-pressed', 'false');
        b.appendChild(document.createTextNode(displayName(spec, value)));
        if (spec.key === 'rank') {
          // 数字紧跟在档名后面（不是挂在徽章上）：它是「读得出」的第二条通道，与卡背同一个数
          // —— 只靠色相排高低对色盲不友好。aria-hidden：读屏已经听到档位名了，数字是重复信息。
          var no = document.createElement('span');
          no.className = 'deck-chip-no';
          no.setAttribute('aria-hidden', 'true');
          no.textContent = numeralOf(spec, value);
          b.appendChild(no);
        }
        var c = document.createElement('span');
        c.className = 'deck-chip-count';
        b.appendChild(c);
        box.appendChild(b);
        chips.push({ spec: spec, value: value, btn: b, count: c });
      });
      host.appendChild(box);
    });

    // 等级那排末尾再挂一条**比例条**（纯装饰、aria-hidden）：六档各占多宽 = 当前筛出来那批里
    // 各档的张数。它是这页唯一的「稀有度有多稀有」的直观量 —— 文字那行只说得出档名。
    // 点击仍然只认 chip（不把比例条做成第二套控件：同一件事两个入口只会互相打架）。
    if (spec.key === 'rank') {
      var rbar = document.createElement('span');
      rbar.className = 'deck-rank-bar';
      rbar.setAttribute('aria-hidden', 'true');
      facetValues(spec).keys.forEach(function (value) {
        var seg = document.createElement('i');
        seg.className = 'home-card-rank--' + value;
        rbar.appendChild(seg);
        rankBar.push({ value: value, seg: seg });
      });
      row.appendChild(rbar);
    }

    facetsWrap.appendChild(row);
  });

  // 结果行：张数走 role="status" 播报（读屏用户看不到网格变短了），「清空筛选」是颗按钮 ——
  // 它只在真有选中项时出现，所以**不能**把张数写在这一层的 textContent 上（会连按钮一起抹掉）。
  var result = document.createElement('p');
  result.className = 'deck-result';
  var resultText = document.createElement('span');
  resultText.setAttribute('role', 'status');
  resultText.setAttribute('aria-live', 'polite');
  var clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'deck-clear';
  clear.textContent = attr('clear', '清空筛选');
  clear.hidden = true;
  var groupBtn = document.createElement('button');
  groupBtn.type = 'button';
  groupBtn.className = 'deck-group-toggle';
  groupBtn.textContent = attr('groupOn', '按系列分组');
  groupBtn.setAttribute('aria-pressed', 'false');
  result.appendChild(resultText);
  result.appendChild(clear);
  result.appendChild(groupBtn);

  var bookBtn = document.createElement('button');
  bookBtn.type = 'button';
  bookBtn.className = 'deck-group-toggle';
  bookBtn.textContent = attr('bookOn', '卡册');
  bookBtn.setAttribute('aria-pressed', 'false');
  var pager = document.createElement('span');
  pager.className = 'deck-pager';
  pager.hidden = true;
  var pagePrev = document.createElement('button');
  pagePrev.type = 'button';
  pagePrev.className = 'deck-page-btn';
  pagePrev.textContent = '‹';
  pagePrev.setAttribute('aria-label', attr('pagePrev', '上一页'));
  var pageLabel = document.createElement('span');
  pageLabel.className = 'deck-page-label';
  var pageNext = document.createElement('button');
  pageNext.type = 'button';
  pageNext.className = 'deck-page-btn';
  pageNext.textContent = '›';
  pageNext.setAttribute('aria-label', attr('pageNext', '下一页'));
  pager.appendChild(pagePrev);
  pager.appendChild(pageLabel);
  pager.appendChild(pageNext);
  result.appendChild(bookBtn);
  result.appendChild(pager);

  // 抽卡按钮：角落那枚像素小人（图与文字都来自站点自己的导航图标语言）。
  // **没有 JS 时它不存在**（脚本注入）—— 与「按钮由脚本注入」同一条口径。
  // 名字（title）是按钮上那两个字，aria-label 说全动作（2026-09-27：从「今日一抽」改成抽卡，
  // 两个名字一起换 —— 留一句「今日一抽」的 aria 会让读屏用户以为一天只能点一次）。
  var drawIcon = attr('drawIcon');
  var draw = document.createElement('button');
  draw.type = 'button';
  draw.className = 'deck-draw';
  draw.setAttribute('aria-label', attr('drawAria', attr('draw', '抽卡')));
  draw.title = attr('draw', '');
  if (drawIcon) {
    var di = document.createElement('img');
    di.src = drawIcon;
    di.width = 26;
    di.height = 26;
    di.alt = '';
    di.setAttribute('aria-hidden', 'true');
    draw.appendChild(di);
  }
  var drawText = document.createElement('span');
  drawText.textContent = attr('draw', '抽卡');
  draw.appendChild(drawText);
  (content?.querySelector('.page-header') || result).appendChild(draw);

  // 探索进度那一条：数字 + 一条细进度条。**不是 aria-live** —— 在弹层里翻卡时它一直在变，
  // 播报会把真正要紧的那几声（换卡播报、奇迹显形）淹掉；读屏用户靠格子上那个隐藏的
  // 「已看过 / 看过卡背」拿状态（见 paintSeen）。
  var prog = document.createElement('p');
  prog.className = 'deck-progress';
  prog.hidden = true;                       // 一张都没探过时不出现
  var progText = document.createElement('span');
  progText.className = 'deck-progress-text';
  var progTrack = document.createElement('span');
  progTrack.className = 'deck-progress-track';
  var progBar = document.createElement('span');
  progBar.className = 'deck-progress-bar';
  progTrack.appendChild(progBar);
  prog.appendChild(progText);
  prog.appendChild(progTrack);

  var empty = document.createElement('p');
  empty.className = 'deck-empty';
  empty.textContent = attr('empty');
  empty.hidden = true;

  // 显形播报（奇迹在 3D 里转出来时）：`role="status"` 与结果行分开 —— 往同一个节点里写
  // 会把上一句话冲掉，而这两件事可能同时发生。
  var srStatus = document.createElement('span');
  srStatus.className = 'sr-only';
  srStatus.setAttribute('role', 'status');
  srStatus.setAttribute('aria-live', 'polite');

  /* ---------- 分组视图（按系列）----------
     63 张 21 行平铺、只有 5 个系列时，「我想看绫华那批」是一件很累的事。分组不给新数据，
     只是把顺序按系列排好、每组前面插一条小标题（标题是网格里的整行项）。
     实现走 CSS 的 `order` 而**不搬 DOM**：`data-i` 与清单下标的对应关系一个字都不动
     （搬 DOM 之后忘记同步下标，就是「点开花信看到雪舞」那类错），而 `<button>` 的
     tab 顺序仍是 DOM 顺序 —— 键盘漫游因此按**视觉顺序**走，见 navList()。 */
  var heads = [];
  var seriesSpec = specBy('series');

  function buildHeads() {
    if (!seriesSpec) return;
    var keys = facetValues(seriesSpec).keys;
    // 分组顺序 = 系列那排 chip 的顺序（张数从多到少），与筛选条的读法一致
    keys.forEach(function (value, gi) {
      var h = document.createElement('h3');
      h.className = 'deck-group-head';
      h.setAttribute('data-series', value);
      h.hidden = true;
      grid.appendChild(h);
      heads.push({ value: value, el: h, order: gi * 1000 });
    });
    // 分组的顺序键写在格子上：不分组时全部清掉（回到清单原序）
    if (!heads.length) groupBtn.hidden = true;
  }

  function applyGrouping() {
    groupBtn.textContent = grouped ? attr('groupOff', '改回平铺') : attr('groupOn', '按系列分组');
    groupBtn.setAttribute('aria-pressed', grouped ? 'true' : 'false');
    grid.classList.toggle('is-grouped', grouped);
    if (!grouped) {
      tiles.forEach(function (t) { t.style.order = ''; });
      heads.forEach(function (h) { h.hidden = true; });
      return;
    }
    heads.forEach(function (h, gi) {
      var n = 0;
      items.forEach(function (it, idx) {
        if (valOf(it, seriesSpec) !== h.value) return;
        n++;
        if (tiles[idx]) tiles[idx].style.order = String(gi * 1000 + n);
      });
      h.el.style.order = String(gi * 1000);
    });
  }

  // 把 seen 画到界面上：进度行 + 每个格子的两点状态 + （分组时）组头那一行。
  // 换卡之后由 `deck:progress` 事件驱动，**不重排网格** —— 只动 class 与文字。
  function paintSeen() {
    var total = items.length, n = seenTotal();
    var tpl = attr('progress', '已探 {seen} / {total}');
    progText.textContent = tpl.replace('{seen}', String(n)).replace('{total}', String(total));
    progBar.style.width = (total ? Math.round((n / total) * 100) : 0) + '%';
    prog.hidden = n === 0;
    prog.setAttribute('aria-label', attr('progressAria', '已看过 {seen} 张，共 {total} 张')
      .replace('{seen}', String(n)).replace('{total}', String(total)));
    tiles.forEach(function (b, idx) {
      if (!b) return;
      var v = seenOf(items[idx]);
      b.classList.toggle('is-seen', !!v);
      b.classList.toggle('is-backseen', !!(v & 2));
      var st = b.querySelector('.deck-tile-state');
      if (st) st.textContent = (v & 2) ? attr('backSeen', '看过卡背') : (v ? attr('seen', '已看过') : '');
    });
    // 系列 chip 的**点亮**（2026-09-26 拍板改判据）：**过六成起淡亮（is-near）、探满全亮
    // （is-complete）** —— 原来「探满才亮」对多数访客等于永远不亮（系列多、凑齐一个系列要
    // 把它每一张都翻过）。与 chip 上的实时计数无关，它讲的是「探到哪了」。
    chips.forEach(function (ch) {
      if (ch.spec.key !== 'series') return;
      var tot = 0, got = 0;
      items.forEach(function (it) {
        if (it.series !== ch.value) return;
        tot++;
        if (seenOf(it)) got++;
      });
      var full = tot > 0 && got === tot;
      ch.btn.classList.toggle('is-complete', full);
      ch.btn.classList.toggle('is-near', !full && tot > 0 && got * 5 >= tot * 3);  // got/tot ≥ 60%，整数比不走浮点
      if (tot) ch.btn.setAttribute('data-seen', got + '/' + tot);
    });
    if (grouped && seriesSpec && !book) applyGrouping();   // 组头那一行也带进度
  }

  /* 卡册视图的分页（2026-09-25）：只让当前这一页的 9 张占格。
     顺序取 navList()（分组时是分组顺序、平铺时是清单原序），所以卡册与筛选、分组都能叠。
     **不搬 DOM**：靠 is-offpage 这类名藏起来，`data-i` 与清单下标的对应关系一个字不动 ——
     与分组视图同一条纪律（见上面 buildHeads 的注释）。 */
  function visibleList() {
    return tiles
      .filter(function (t) { return t && !t.classList.contains('is-filtered'); })
      .sort(function (a, b) {
        var oa = parseInt(a.style.order, 10) || 0, ob = parseInt(b.style.order, 10) || 0;
        return oa !== ob ? oa - ob : tileIndex(a) - tileIndex(b);
      });
  }

  function paintPages() {
    var vis = visibleList();
    var size = pageSize();
    var pages = Math.max(1, Math.ceil(vis.length / size));
    if (bookPage > pages) bookPage = pages;
    if (bookPage < 1) bookPage = 1;
    var from = (bookPage - 1) * size, to = from + size;
    tiles.forEach(function (t) { if (t) t.classList.remove('is-offpage'); });
    // 平铺与卡册**都分页**（2026-09-25）。只在一页时下面的 pager 会自己收起来，
    // 所以「57 张一次铺满」那种长页面不会再出现，而单页筛选结果也不会多出一条没用的控件。
    vis.forEach(function (t, idx) { if (idx < from || idx >= to) t.classList.add('is-offpage'); });
    pager.hidden = pages <= 1;
    pageLabel.textContent = attr('page', '第 {n} / {m} 页')
      .replace('{n}', String(bookPage)).replace('{m}', String(pages));
    pagePrev.disabled = bookPage <= 1;
    pageNext.disabled = bookPage >= pages;
    // 组标题：卡册里没有它的位置（一行只放三张）一律收起；平铺时按「本页有没有这一组的格子」
    // 判 —— 分页之后某一组可能整组都在别的页上，不收的话页首会挂着一条没有内容的标题。
    if (heads.length) {
      heads.forEach(function (h) {
        if (book) { h.el.hidden = true; return; }
        var any = vis.some(function (t, idx) {
          if (idx < from || idx >= to) return false;
          var m = t.querySelector('.deck-tile-meta');
          return !!m && m.getAttribute('data-series') === h.value;
        });
        h.el.hidden = !any;
      });
    }
  }

  // 「共 12 张（艾米莉亚 · 金边+玻璃 · 传世）」：把当前选中的项按维度顺序摊开，
  // 同一个维度内用 +（OR）、维度之间用 ·（AND）—— 与筛选的语义同一个读法。
  function summary(shown) {
    var parts = [];
    facets.forEach(function (spec) {
      var sel = selectFacet(spec);
      if (!sel.length) return;
      parts.push(sel.map(function (v) { return displayName(spec, v); }).join('+'));
    });
    var text = attr('count', '共 {n} 张').replace('{n}', String(shown));
    return parts.length ? text + '（' + parts.join(' · ') + '）' : text;
  }

  // 当前**看得见**的格子，按视觉顺序（分组时是 order，平铺时是清单原序）。
  // 键盘漫游与「随机翻一张」都走它 —— 少一处口径，就少一次「抽到一张看不见的卡」。
  // 当前**看得见**的格子（分组时是 order，平铺时是清单原序）—— 键盘漫游走它。
  // **分页之后一律排掉不在本页的**（平铺也排，2026-09-25）：键盘不该漫游到看不见的格子上。
  function navList() {
    return visibleList().filter(function (t) { return !t.classList.contains('is-offpage'); });
  }

  function tileIndex(t) { return parseInt(t.getAttribute('data-i'), 10) || 0; }

  /* ---------- 抽卡（2026-09-27：原来的「今日一抽」改成「抽卡」）----------

     原来那条是「按访客本地日期洗一遍、取下一张没看过的」—— 现在换成**等级加权 + 软保底**：
     同一天连点就是连抽，与日期无关。日期种子那三小段（hash01 / todaySeed / pickToday）随之从
     这一支撤掉：它们在本文件里只为那一处存在，撤掉之后「两份副本必须逐行相同」这条负担
     （check-deck.mjs 的守卫）也不必再扛 —— 首页那一支（home-deck.js 的 hash01 / daySeed /
     pickDailySubset）仍是**那副牌自己的**口径（今天的 12 张），与抽卡无关。

     三条口径：

       ① **权重按等级**（GACHA_W）：档越高越难出。表里的数字是「相对次数」而不是概率 ——
          档内还要按张数摊，所以 23 张收藏与 1 张奇迹的实际概率差比这张表更极端。
          按 `rank` **真值**算，不按 `rankWall`：奇迹在墙上借「收藏」的名字显示
          （见 deck-manifest.html 那段），拿显示名当权重会让那一张变成「稀有的收藏」，
          抽中了也永远不显形。
       ② **软保底**（GACHA_PITY_*）：连抽若干次没出「史诗及以上」就开始给高档加权，到
          GACHA_PITY_HARD 直接必出。计数记在 localStorage（`deck:gacha`）、**跨会话连续** ——
          只放内存里的话刷新一下就归零，「快出来了」那口气就没了。
          硬保底只在池子里真有高档时生效：筛选到只剩收藏档时不该无卡可抽。
       ③ **刚抽到的那张压权重**（×0.08，不是硬排除）：57 张里连点两次同一张看着像按钮坏了；
          而硬排除在小池子里会变成「必定换一张」的假随机（那不是随机，是发牌）。

     池子是**当前看得见的那一批**（visibleList）—— 筛完再抽，抽的应当是筛出来的那些。 */
  var GACHA_W = { collector: 100, rare: 42, epic: 16, arcane: 6, legend: 2, miracle: .5 };
  var GACHA_PITY_START = 10;   // 第 10 次起开始抬高档权重
  var GACHA_PITY_HARD = 25;    // 到这一次直接必出「史诗及以上」
  var GACHA_PITY_STEP = .6;    // 每多空一次，高档权重 +60%
  var GACHA_REPEAT = .08;      // 上一张重复出现的权重折扣
  var GACHA_KEY = 'deck:gacha';
  var HIGH_RANKS = ['epic', 'arcane', 'legend', 'miracle'];

  function loadGacha() {
    try {
      var st = JSON.parse(window.localStorage.getItem(GACHA_KEY)) || {};
      return { pity: st.pity | 0, pulls: st.pulls | 0, high: st.high | 0 };
    } catch (e) {
      return { pity: 0, pulls: 0, high: 0 };   // 隐私模式：抽卡照抽，只是保底不跨会话
    }
  }
  function saveGacha(st) {
    try { window.localStorage.setItem(GACHA_KEY, JSON.stringify(st)); } catch (e) { /* 同上 */ }
  }
  function isHigh(it) { return HIGH_RANKS.indexOf(it && it.rank) >= 0; }

  function gachaWeight(it, pity) {
    var w = GACHA_W[it && it.rank] || GACHA_W.collector;
    if (isHigh(it) && pity >= GACHA_PITY_START) w *= 1 + (pity - GACHA_PITY_START + 1) * GACHA_PITY_STEP;
    return w;
  }

  /* 按权重抽一个 —— 累加 total 再减着走，别写成「先算前缀和数组」：这里的池子最多几十格，
     一次遍历够用，而少一段中间数组就少一处能写错的边界。 */
  function pickWeighted(list, weightOf) {
    var total = 0, i, w;
    for (i = 0; i < list.length; i++) total += weightOf(list[i]);
    var r = Math.random() * total;
    for (i = 0; i < list.length; i++) {
      w = weightOf(list[i]);
      if ((r -= w) < 0) return list[i];
    }
    return list[list.length - 1];     // 浮点误差的兜底（total 为 0 时也落到这里）
  }

  /* 抽一张并记账。返回 {tile, item}。 */
  function gachaPick(vis) {
    var st = loadGacha();
    var hi = vis.filter(function (t) { return isHigh(itemOf(t)); });
    var pool = (st.pity >= GACHA_PITY_HARD && hi.length) ? hi : vis;
    var last = lastDraw;
    function weightOf(t) {
      var it = itemOf(t);
      var w = gachaWeight(it, st.pity);
      return (last && it && it.id === last) ? w * GACHA_REPEAT : w;
    }
    var tile = pickWeighted(pool, weightOf);
    var it = itemOf(tile);
    st.pulls += 1;
    if (isHigh(it)) { st.pity = 0; st.high += 1; } else { st.pity += 1; }
    saveGacha(st);
    lastDraw = (it && it.id) || '';
    return { tile: tile, item: it };
  }

  function apply() {
    if (content) {
      const series = state.series || [];
      const single = series.length === 1 ? series[0] : '';
      content.querySelector('h1').textContent = single || '全部卡片';
      const count = single ? items.filter(card => card.series === single).length : items.length;
      content.querySelector('.post-description').textContent = count + ' 张收藏卡';
      drawText.textContent = single ? '从' + single + '中抽一张' : attr('draw');
      draw.setAttribute('aria-label', drawText.textContent + '，撕开卡包看结果');
    }
    var shown = 0;
    tiles.forEach(function (tile) {
      var ok = matches(itemOf(tile));
      tile.classList.toggle('is-filtered', !ok);
      if (ok) shown++;
    });

    chips.forEach(function (c) {
      var n = countOf(c.spec, c.value);
      var on = selectFacet(c.spec).indexOf(c.value) >= 0;
      c.count.textContent = n;
      c.btn.classList.toggle('is-active', on);
      c.btn.classList.toggle('is-empty', !on && n === 0);
      c.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      // 0 张且没选中的项点不动（点下去只有空网格）。**选中的那颗永远可点** —— 取消要靠它 ——
      // 而且它不可能是 0 张：结果集本来就含它（countOf 的口径里跳过了它自己那一排）。
      // 这条不变量顺带免掉了焦点处理：可点的 chip 不会因为「自己这一下」变成 disabled，
      // 所以按下去之后焦点不会掉到 body 上，也就不需要在 apply 末尾把焦点接回来。
      c.btn.disabled = !on && n === 0;
    });

    // 组标签的两态：这一档「够得着的」全都选着 = 按下（再按一下就是整档取消）。
    tiers.forEach(function (t) {
      var sel = selectFacet(t.spec);
      var reach = tierValues(t.spec, t.tier).filter(function (v) {
        return sel.indexOf(v) >= 0 || countOf(t.spec, v) > 0;
      });
      var all = reach.length > 0 && reach.every(function (v) { return sel.indexOf(v) >= 0; });
      t.btn.classList.toggle('is-active', all);
      t.btn.setAttribute('aria-pressed', all ? 'true' : 'false');
      t.btn.disabled = reach.length === 0;
    });

    // 比例条：宽度按**当前**张数（其它排一改，这条也跟着改 —— 它说的是「眼下这批」的构成）
    rankBar.forEach(function (r) {
      var n = countOf(specBy('rank'), r.value);
      r.seg.style.flexGrow = String(n);
      r.seg.classList.toggle('is-zero', n === 0);
    });

    // 分组标题：那一组当前还剩几张（全被筛掉时标题也不该留着）
    if (grouped && seriesSpec) {
      heads.forEach(function (h) {
        var n = 0, got = 0;
        items.forEach(function (it, idx) {
          if (valOf(it, seriesSpec) === h.value && tiles[idx] && !tiles[idx].classList.contains('is-filtered')) {
            n++;
            if (seenOf(it)) got++;
          }
        });
        var head = attr('groupHead', '{series} · {n} 张')
          .replace('{series}', h.value).replace('{n}', String(n));
        // 这一组探了多少（一张都没探过就不加这一截，免得组头堆满「0 / 24」）
        if (got) head += ' · ' + attr('progress', '已探 {seen} / {total}')
          .replace('{seen}', String(got)).replace('{total}', String(n));
        h.el.textContent = head;
        h.el.hidden = n === 0;
      });
    }

    paintPages();
    resultText.textContent = summary(shown);
    if (query) resultText.textContent += attr('searchHit', ' · 搜「{q}」').replace('{q}', query);
    clear.hidden = !facets.some(function (spec) { return selectFacet(spec).length; });
    /* 折叠时那颗按钮上的角标：有筛选就必须看得见，否则「筛过了」这件事被自己藏起来。
       数字只算 chip 那几维（不含搜索词 —— 搜索框自己就在外面显示着）。 */
    var activeN = facets.reduce(function (a, spec) { return a + selectFacet(spec).length; }, 0);
    facetToggleCount.textContent = activeN ? String(activeN) : '';
    facetToggleCount.hidden = !activeN;
    facetToggle.setAttribute('aria-label', activeN
      ? attr('facetsToggle', '筛选') + '（' + activeN + '）'
      : attr('facetsToggle', '筛选'));
    empty.hidden = shown > 0;
    draw.disabled = shown === 0;
    syncURL();
  }

  bar.addEventListener('click', function (e) {
    var el = e.target;
    if (!el || !el.closest) return;
    // 置灰的 chips / 组标签自己拒绝：真实的指针与键盘事件根本到不了这里（disabled 的表单控件
    // 不派发 click），但**合成事件**（dispatchEvent）会绕过那一层 —— 与其靠浏览器那一层，
    // 不如在这里明写一句，置灰的语义才是这一支脚本自己保证的。
    var tierBtn = el.closest('.deck-filter-tier');
    if (tierBtn && bar.contains(tierBtn)) {
      if (tierBtn.disabled) return;
      var tSpec = specBy(tierBtn.getAttribute('data-facet'));
      if (tSpec) toggleTier(tSpec, tierBtn.getAttribute('data-tier'));
      apply();
      return;
    }
    var chip = el.closest('.deck-chip');
    if (!chip || !bar.contains(chip) || chip.disabled) return;
    var spec = specBy(chip.getAttribute('data-facet'));
    if (spec) toggle(spec, chip.getAttribute('data-value') || '');
    apply();
  });

  clear.addEventListener('click', function () {
    facets.forEach(function (spec) { state[spec.key] = []; });
    apply();
  });

  groupBtn.addEventListener('click', function () {
    grouped = !grouped;
    applyGrouping();
    apply();
  });

  bookBtn.addEventListener('click', function () {
    book = !book;
    bookPage = 1;
    bookBtn.setAttribute('aria-pressed', book ? 'true' : 'false');
    bookBtn.textContent = attr(book ? 'bookOff' : 'bookOn', book ? '退出卡册' : '卡册');
    wall.classList.toggle('is-book', book);
    if (!book && grouped) applyGrouping();
    apply();
  });

  pagePrev.addEventListener('click', function () { bookPage--; paintPages(); syncURL(); });
  pageNext.addEventListener('click', function () { bookPage++; paintPages(); syncURL(); });

  wall.insertBefore(srStatus, grid);
  wall.insertBefore(empty, grid);
  wall.insertBefore(result, empty);
  wall.insertBefore(prog, empty);
  wall.insertBefore(bar, result);

  /* ---------- 筛选状态 ↔ 地址栏 ----------
     格式：`?series=绫华,艾米莉亚&style=gold&rank=legend&group=series`（多选用逗号）。
     值一律用**清单里的原值**（不是中文显示名）：URL 与清单同一套词汇，改显示名不会改地址。
     自己解析而不用 URLSearchParams：这一支脚本与全站其它脚本一样只依赖最老的 DOM API，
     而且多值那种写法（逗号分隔）本来就要自己拆。 */
  var inited = false;

  function encodeState() {
    var parts = [];
    facets.forEach(function (spec) {
      var sel = selectFacet(spec);
      if (!sel.length) return;
      parts.push(spec.key + '=' + sel.map(encodeURIComponent).join(','));
    });
    if (grouped && seriesSpec) parts.push('group=series');
    if (query) parts.push('q=' + encodeURIComponent(query));
    if (book) parts.push('book=1');
    // 页码不分视图：平铺也一样写（分享出去的链接要能落到同一页）
    if (bookPage > 1) parts.push('page=' + bookPage);
    return parts.length ? '?' + parts.join('&') : '?view=all';
  }

  function syncURL() {
    if (!inited || !window.history || !history.replaceState) return;
    try {
      // hash 要原样留着：它是「现在打开着哪一张卡」（home-deck.js 写的），与筛选是两回事
      history.replaceState(null, '', location.pathname + encodeState() + location.hash);
    } catch (e) { /* 改不了地址不影响筛选本身 */ }
  }

  function readURL() {
    var qs = location.search.replace(/^\?/, '');
    if (!qs) return;
    qs.split('&').forEach(function (pair) {
      var eq = pair.indexOf('=');
      if (eq < 0) return;
      var key = pair.slice(0, eq);
      var raw = pair.slice(eq + 1);
      if (key === 'group') { grouped = raw === 'series'; return; }
      if (key === 'q') { query = decodeURIComponent(raw).toLowerCase(); searchBox.value = decodeURIComponent(raw); return; }
      if (key === 'book') { book = raw === '1'; return; }
      if (key === 'page') { bookPage = parseInt(raw, 10) || 1; return; }
      var spec = specBy(key);
      if (!spec) return;
      var known = facetValues(spec).keys;
      var vals = raw.split(',').map(function (v) {
        try { return decodeURIComponent(v); } catch (e) { return v; }
      }).filter(function (v) { return known.indexOf(v) >= 0; });   // 地址里带了不认识的项 = 忽略
      if (vals.length) state[spec.key] = vals;
    });
  }

  /* ---------- 格子：<div> → <button>（没有 JS 时不存在这一步） ---------- */

  var upgraded = false;
  var openFromHash = null;   // 由下面的 if 块赋值（严格模式下块里的函数声明外面看不见，所以走 var）

  // 弹层是 home-deck.js 提供的（它同时是首页那支）。它没加载时**不升级**：
  // 一个按下去没反应的按钮比一张普通的卡更糟（与「按钮由脚本注入」同一条理由）。
  if (window.homeDeck && typeof window.homeDeck.openAt === 'function') {
    var openTpl = attr('open', '{label}');
    tiles = tiles.map(function (tile) {
      var i = parseInt(tile.getAttribute('data-i'), 10);
      var it = items[i];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'deck-tile';
      b.setAttribute('data-i', String(i));
      // 按钮名把「谁」与「点开会怎样」都说全：读屏用户听到的不是一串没有主语的「按钮」。
      // 等级用 `rankWallLabel`（显形前的隐藏档报「收藏」，见文件头第 8 条）。
      var meta = [it.series, it.rankWallLabel].filter(Boolean).join(' · ');
      var name = openTpl.replace('{label}', it.label || '');
      b.setAttribute('aria-label', meta ? name + '（' + meta + '）' : name);
      b.setAttribute('title', it.label || '');
      while (tile.firstChild) b.appendChild(tile.firstChild);
      // 探索进度的状态节点：肉眼看到的是角上一个小点（CSS 的 ::after），
      // 读屏用户拿不到那个点 —— 这句隐藏文本就是它的无障碍那一半。
      var dot = document.createElement('span');
      dot.className = 'deck-tile-dot';
      dot.setAttribute('aria-hidden', 'true');
      b.appendChild(dot);
      var state = document.createElement('span');
      state.className = 'deck-tile-state sr-only';
      b.appendChild(state);
      tile.parentNode.replaceChild(b, tile);
      return b;
    });
    upgraded = true;

    grid.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.deck-tile') : null;
      if (!btn || !grid.contains(btn)) return;
      // opener 传这一格：弹层关掉时焦点回到它（home-deck.js 的 lastOpener 机制）
      window.homeDeck.openAt(parseInt(btn.getAttribute('data-i'), 10), btn);
    });

    /* ---------- 意图预取：指针/键盘焦点停在某一格上 200 ms，就先把这一张的 xl + 深度图取回来 ----------
       这一页的卡片墙自己只带 272/412/544（`sizes` 206px），而点开弹层要的是 xl（760）+ 深度图，
       合计约 64 KB —— 原来一张都不预取（2026-09-22 之前的注释写着「他可能一张都不点开」，那是对的：
       一进页面就为 63 张卡各下 64 KB 是灾难）。悬停**加 200 ms 停留**才取，是这两者之间的中点：
       指针扫过不算意图，停住了才算。键盘用户在 focusin 上走同一条路。 */
    var intentTimer = null;
    function warmTile(el) {
      var idx = parseInt(el.getAttribute('data-i'), 10);
      if (!window.homeDeck || !window.homeDeck.prefetchAt || isNaN(idx)) return;
      // 只取**停住的这一张**（xl + 深度图，约 64 KB）：他还没点，多取一张就是白下。
      // 后面那几张由弹层自己管 —— 打开时会按「这一张先、后两张随后」的顺序补上（见 home-deck.js）。
      window.homeDeck.prefetchAt(idx, 1, true);
    }
    function armTile(e) {
      var el = e.target && e.target.closest ? e.target.closest('.deck-tile') : null;
      if (!el || !grid.contains(el)) return;
      if (intentTimer) window.clearTimeout(intentTimer);
      intentTimer = window.setTimeout(function () { intentTimer = null; warmTile(el); }, 200);
    }
    grid.addEventListener('pointerover', armTile);
    grid.addEventListener('focusin', armTile);
    grid.addEventListener('pointerleave', function () {
      if (intentTimer) { window.clearTimeout(intentTimer); intentTimer = null; }
    });

    /* ---------- 键盘：网格漫游（roving tabindex）----------
       整面墙只有一格在 tab 序列里（进墙一次 Tab），进来之后用方向键走。不这么做的话
       63 张卡就是 63 次 Tab —— 本站别的列表都没有这么长。 */
    function setTabStop(tile) {
      tiles.forEach(function (t) { t.tabIndex = t === tile ? 0 : -1; });
    }

    function columns() {
      var vis = navList();
      if (!vis.length) return 1;
      var top = vis[0].getBoundingClientRect().top;
      var n = 1;
      for (var i = 1; i < vis.length; i++) {
        if (Math.abs(vis[i].getBoundingClientRect().top - top) < 2) n++;
        else break;      // 第一行结束：这个数就是当前列数（auto-fill 随视口变，不能写死）
      }
      return n;
    }

    grid.addEventListener('keydown', function (e) {
      var tile = e.target && e.target.closest ? e.target.closest('.deck-tile') : null;
      if (!tile || !grid.contains(tile)) return;
      var vis = navList();
      var at = vis.indexOf(tile);
      if (at < 0) return;
      var to = -1;
      switch (e.key) {
        case 'ArrowRight': to = at + 1; break;
        case 'ArrowLeft': to = at - 1; break;
        case 'ArrowDown': to = at + columns(); break;
        case 'ArrowUp': to = at - columns(); break;
        case 'Home': to = 0; break;
        case 'End': to = vis.length - 1; break;
        default: return;
      }
      if (to < 0 || to >= vis.length || to === at) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      setTabStop(vis[to]);
      vis[to].focus();
    });

    // 指针点过之后，那个格子成为新的 tab 落点（roving tabindex 的常规做法：
    // 键盘用户从「上次看到的地方」继续，而不是每次都从第一格重来）。
    grid.addEventListener('focusin', function (e) {
      var tile = e.target && e.target.closest ? e.target.closest('.deck-tile') : null;
      if (tile && grid.contains(tile)) setTabStop(tile);
    });

    /* 抽卡（2026-09-27：从「今日一抽」改成按等级加权 + 软保底的抽卡，见 gachaPick）：
       抽一张 → 翻到它那一页 → 开弹层并**撕开卡包**。
       池子取 visibleList()（**不受卡册分页限制**）：抽到的卡可能在别的页上，
       那就先把卡册翻到它那一页再开 —— 不然「抽了一张，墙上没有它」。 */
    draw.addEventListener('click', function () {
      var vis = visibleList();
      if (!vis.length) return;
      var got = gachaPick(vis);
      var at = vis.indexOf(got.tile);
      if (at >= 0) { bookPage = Math.floor(at / pageSize()) + 1; paintPages(); syncURL(); }
      /* 抽到的是谁，**在弹层开之前**先播一次：撕包、翻面全在画布上，读屏用户拿不到任何信号，
         而弹层里那些控件名字说的是「这张卡」，不会说「你刚抽到了什么」。
         显形那条播报（deck:reveal）要等弹层打开、3D 转起来之后才来，晚得多。 */
      srStatus.textContent = attr('drawAnnounce', '{label}')
        .replace('{label}', got.item.label || '')
        .replace('{rank}', got.item.rankLabel || '');
      window.homeDeck.openAt(tileIndex(got.tile), got.tile, { deal: true });   // 开包动画只在抽卡这条路
    });

    /* ---------- 深链：/collection/#deck-07 直接开那一张 ----------
       序号口径与格子上的 `#07`、弹层里的 `07 / 63` 一致（清单顺序，1 起）。
       打开的时机在 apply() 之后（格子已就位、弹层才能量到画布尺寸）。
       写成 var 赋值的函数表达式而不是函数声明：这一段在 if 块里，而**严格模式下的块级函数声明
       只活在那个块里**，外面那句 `if (upgraded) openFromHash()` 会拿到一个未定义的名字。 */
    openFromHash = function () {
      var m = /^#deck-(\d{1,3})$/.exec(location.hash || '');
      if (!m) return;
      var idx = parseInt(m[1], 10) - 1;
      if (!(idx >= 0 && idx < items.length)) return;
      if (tiles[idx] && tiles[idx].classList.contains('is-filtered')) return;  // 筛掉了就不开
      /* 深链那张可能在别的页上（平铺分页之后常态）：先把墙翻到它那一页再开 ——
         否则弹层里是一张墙上找不到的卡，与抽卡那条同一个理由。 */
      var pos = visibleList().indexOf(tiles[idx]);
      if (pos >= 0) {
        var want = Math.floor(pos / pageSize()) + 1;
        if (want !== bookPage) { bookPage = want; paintPages(); syncURL(); }
      }
      window.homeDeck.openAt(idx, tiles[idx] || null);
    }

    /* ---------- 奇迹显形：把那一格的名字行换回真名 ----------
       显形只发生在 card-3d.js 的闭包里，它广播 `deck:reveal`（见那里的注释）。
       筛选项**不动**：隐藏档不进筛选条是这一页刻意的口径（deck-manifest.html 里写着），
       这里只更新那一格自己 —— 而且它就是「你找到了什么」的回报。 */
    // 探索进度：home-deck.js 记完账广播一次（它不知道墙上有几格、也不该知道）
    document.addEventListener('deck:progress', function (e) {
      var d = (e && e.detail) || {};
      if (!d.id) return;
      seen[d.id] = d.flags | 0;
      paintSeen();
    });

    document.addEventListener('deck:reveal', function (e) {
      var d = (e && e.detail) || {};
      items.forEach(function (it, n) {
        if (it.rank !== 'miracle') return;
        var tile = tiles[n];
        if (!tile) return;
        var meta = tile.querySelector('.deck-tile-meta');
        if (meta) meta.textContent = [it.series, it.rankLabel].filter(Boolean).join(' · ');
        /* 卡背那两样也是服务端按 rankWall / rankWallNo 渲染的（显形前是「Ⅰ 收藏」），
           与上面 meta 同口径一起换成真值 —— 否则翻到卡背还是「收藏」。
           数字与名字是**两个** span：整段 textContent 会把数字那一格一起冲掉。 */
        var backNo = tile.querySelector('.home-card-backno');
        if (backNo) backNo.textContent = it.rankNo || '';
        var backName = tile.querySelector('.home-card-backname-text');
        if (backName) backName.textContent = it.rankLabel || '';
        tile.classList.add('is-revealed');
        srStatus.textContent = attr('reveal', '{label}：{rank}')
          .replace('{label}', it.label || d.label || '')
          .replace('{rank}', it.rankLabel || '');
      });
    });
  }

  // 指针与悬停的「可点」暗示挂在 html 上（同 nav-toggle.js 的 has-nav-toggle）：
  // 没有走到 Upgrade 那一步时不会出现「看着能点、点了没反应」。
  if (window.homeDeck) document.documentElement.classList.add('has-deck-wall');

  if (seriesSpec) buildHeads();
  else groupBtn.hidden = true;
  readURL();
  /* 地址里带着筛选参数进来（分享链接 / 刷新）时**自动展开**：状态不能藏在自己身后。
     注意只在恢复时展开一次 —— 交互中间不动它，否则打字搜索会把面板弹开。 */
  if (facets.some(function (spec) { return spec.key !== 'series' && selectFacet(spec).length; }) || state.series.length > 1) setFacetsOpen(true);
  applyGrouping();
  // 第一格进 tab 序列 —— roving tabindex 的起点。**不是「第一格可见的」**：筛选会变，
  // 落点跟着变会让「进墙后第一个方向键从哪里开始」不可预测；固定第一格，方向键再走到想去的地方。
  if (upgraded) tiles.forEach(function (t, n) { t.tabIndex = n === 0 ? 0 : -1; });
  apply();
  paintSeen();          // 格子就位之后画一次进度（之后靠 deck:progress 驱动）
  inited = true;
  syncURL();
  if (openFromHash) openFromHash();
})();
