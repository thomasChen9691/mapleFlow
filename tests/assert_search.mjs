/**
 * 搜索入口·行为断言（候选 12 工单 0050 决议⑧：新引擎与新契约一起出生）
 * ============================================================
 * 被测对象（两个站点层引擎；2026-10-24 ADR-0013 起合称「搜索前端」）：
 *   assets/js/mf-search-entry-engine.js
 *     registerSearchEntry(params, env) —— 快捷键入口纯函数 seam：
 *     · params.searchUrl 由 Hugo 构建期经 js.Build params（@params）注入，
 *       在装配入口 mf-search-overlay.js 里导入后传入；本引擎零 Hugo 依赖，
 *       故可被 Node 直接导入测试（reveal 同款纪律：只测源码，不经构建）。
 *     · env = { document, location, openSearch? } —— 测试传 jsdom 样本与
 *       location 桩；openSearch 是浮层装配成功时的钩子（ADR-0013 决策 4：
 *       有钩子开浮层、无钩子回落 searchUrl 跳转）。
 *   assets/js/mf-search-overlay-engine.js
 *     initSearchOverlay(doc, win, config) —— 浮层引擎纯函数 seam（ADR-0013
 *     决策 3）：config 注入 indexUrl / fetchImpl / fuseFactory / navigate，
 *     返回 { open, close } 或 null（挂点缺失即降级）。
 * 断言方式：每个行为一个用例——装样本 DOM → 调 register → 派发键盘事件 →
 *   断言可观测效果（location.href 跳转 / 焦点落点 / 事件是否被 prevent）。
 *
 * 契约定义处 = mf-search-entry-engine.js 文件头 docstring（工单 0050 决议⑤：
 * 新文件自有 docstring，与 fastsearch.js 快照契约并列互指、不合并）。
 * 与 ADR-0010 决策 5 的关系：该决议否决的是「为 fastsearch 遗留快照立 jsdom
 * 套件」；本套件测的是按 ADR-0007 纪律「与新契约一起出生」的新引擎。
 *
 * 跑法：npm test（package.json 串联 assert_reveal.mjs + 本文件）
 */
import { JSDOM } from 'jsdom';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { check, finish, installPage } from './dom.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = path.join(REPO, 'assets/js/mf-search-entry-engine.js');
const SEARCH_URL = '/mapleFlow/search.html'; // 独立字面量：生产子路径形态（config.production.toml 的 baseURL）
const ARTICLE_HREF = 'http://localhost/posts/foo.html';

/** 装一个样本页面：非 search 页（文章页），无表单焦点 */
function installArticlePage() {
    return installPage({
        html: '<!DOCTYPE html><html><body><article><p>正文</p></article></body></html>',
        href: ARTICLE_HREF,
        pathname: '/posts/foo.html',
    });
}

/** 派发一次 `/` keydown；返回事件对象（供 defaultPrevented 断言） */
function pressSlash(env, opts = {}) {
    const { KeyboardEvent } = env.document.defaultView;
    const ev = new KeyboardEvent('keydown', Object.assign({ key: '/', bubbles: true, cancelable: true }, opts));
    (opts.on || env.document).dispatchEvent(ev);
    return ev;
}

const { registerSearchEntry } = await import(pathToFileURL(ENGINE).href);

// ---- 行为 1：非 search 页按 `/` → 有 openSearch 钩子时开浮层、不跳转
//      （ADR-0013 决策 4：浮层装配成功时快捷键的就地形态）
{
    const env = installArticlePage();
    let opened = 0;
    env.openSearch = () => { opened += 1; };
    registerSearchEntry({ searchUrl: SEARCH_URL }, env);
    const ev = pressSlash(env);
    check('非 search 页按 / 调 openSearch 钩子（不跳转）',
        opened === 1 && env.location.href === ARTICLE_HREF && ev.defaultPrevented,
        `got opened=${opened} href=${env.location.href} prevented=${ev.defaultPrevented}`);
}

// ---- 行为 1b：无 openSearch 钩子 → 回落跳转 searchUrl（原轻形态降级为兜底）
{
    const env = installArticlePage();
    registerSearchEntry({ searchUrl: SEARCH_URL }, env);
    pressSlash(env);
    check('无浮层钩子时按 / 仍跳转 searchUrl（兜底不破）',
        env.location.href === SEARCH_URL, `got href=${env.location.href}`);
}

// ---- 行为 2：焦点在表单元素时按 `/` 不拦截（`/` 是合法输入字符；决议④门控）
{
    const env = installPage({
        html: '<!DOCTYPE html><html><body><input id="q" type="text"></body></html>',
        href: ARTICLE_HREF,
        pathname: '/posts/foo.html',
    });
    registerSearchEntry({ searchUrl: SEARCH_URL }, env);
    const ev = pressSlash(env, { on: env.document.getElementById('q') });
    check('焦点在 input 按 / 不跳转',
        env.location.href === ARTICLE_HREF, `got href=${env.location.href}`);
    check('焦点在 input 按 / 不 preventDefault（放行输入）',
        ev.defaultPrevented === false, 'event was prevented');
}

// ---- 行为 3：按着 Ctrl/Meta/Alt 时按 `/` 不拦截（让位浏览器与系统快捷键；决议④门控）
{
    const env = installArticlePage();
    registerSearchEntry({ searchUrl: SEARCH_URL }, env);
    const cases = [
        ['Ctrl', { ctrlKey: true }],
        ['Meta', { metaKey: true }],
        ['Alt', { altKey: true }],
    ];
    let allPass = true;
    for (const [label, opts] of cases) {
        const ev = pressSlash(env, opts);
        const ok = env.location.href === ARTICLE_HREF && !ev.defaultPrevented;
        if (!ok) allPass = false;
        check(`${label} + / 不跳转不拦截`, ok, `href=${env.location.href}, prevented=${ev.defaultPrevented}`);
    }
    check('三种修饰键组合全部放行', allPass);
}

// ---- 行为 4：当前即 search 页时按 `/` 只聚焦 #searchInput，不跳转不刷新（决议③附带细节）
{
    const env = installPage({
        html: '<!DOCTYPE html><html><body><div id="searchbox">'
            + '<input id="searchInput" type="search"></div><ul id="searchResults"></ul></body></html>',
        href: 'http://localhost/mapleFlow/search.html',
        pathname: '/mapleFlow/search.html',
    });
    registerSearchEntry({ searchUrl: SEARCH_URL }, env);
    const ev = pressSlash(env);
    const input = env.document.getElementById('searchInput');
    check('search 页按 / 不跳转（href 不变）',
        env.location.href === 'http://localhost/mapleFlow/search.html', `got href=${env.location.href}`);
    check('search 页按 / 聚焦 #searchInput', env.document.activeElement === input,
        `activeElement=${env.document.activeElement && env.document.activeElement.id}`);
    check('search 页按 / 仍 preventDefault（不让 / 触发页内查找）', ev.defaultPrevented === true,
        'event not prevented');
}

// ---- 行为 5：searchUrl 缺失 / 为空 / 非字符串 → 静默不注册（决议⑥降级：
//      菜单「搜索」链接兜底，绝不猜 URL；fixture 无 search 页时同走此路径）
{
    const cases = [
        ['缺失', {}],
        ['空串', { searchUrl: '' }],
        ['非字符串', { searchUrl: 42 }],
    ];
    for (const [label, config] of cases) {
        const env = installArticlePage();
        registerSearchEntry(config, env);
        const ev = pressSlash(env);
        check(`searchUrl ${label} → 按 / 无动作（静默降级）`,
            env.location.href === ARTICLE_HREF && !ev.defaultPrevented,
            `href=${env.location.href}, prevented=${ev.defaultPrevented}`);
    }
}

// ============================================================
// 浮层引擎（ADR-0013）：initSearchOverlay(doc, win, config)
// 样本 DOM 镜像 themes/maplemod/layouts/partials/search-overlay.html 的契约
// ============================================================
const OVERLAY_ENGINE = path.join(REPO, 'assets/js/mf-search-overlay-engine.js');
const INDEX_URL = '/mapleFlow/index.json';

/** 镜像主题 partial 的 DOM 契约（引擎 docstring 是唯一定义处，此处是样本） */
function overlaySample() {
    return `<!DOCTYPE html><html><body>
<a class="mf-search-link" href="${SEARCH_URL}" aria-label="搜索">icon</a>
<div class="mf-search-overlay" id="mfSearchOverlay" role="dialog" aria-modal="true" aria-label="搜索" hidden>
  <div class="mf-search-backdrop"></div>
  <div class="mf-search-panel">
    <div class="mf-search-box">
      <input id="mfSearchInput" type="search" maxlength="64" aria-label="搜索" autocomplete="off">
      <button type="button" class="mf-search-close" aria-label="关闭搜索">×</button>
    </div>
    <ul class="mf-search-results" id="mfSearchResults" role="listbox" aria-label="搜索结果"></ul>
    <p class="mf-search-empty" hidden>没有匹配的结果</p>
    <p class="mf-search-error" hidden>索引加载失败</p>
  </div>
</div></body></html>`;
}

/** 装浮层样本；fetchImpl / fuseFactory / navigate 全部可注入 */
function installOverlay({ records, fetchFails = false, fuseImpl } = {}) {
    const dom = new JSDOM(overlaySample(), { url: 'http://localhost/posts/foo.html' });
    const doc = dom.window.document;
    let fetchCalls = 0;
    const fetchImpl = async () => {
        fetchCalls += 1;
        if (fetchFails) { throw new Error('network down'); }
        return { ok: true, json: async () => records };
    };
    const fuseCalls = [];
    const fuseFactory = (items, options) => {
        fuseCalls.push({ items, options });
        return fuseImpl || { search: () => [] };
    };
    const navigated = [];
    return { dom, doc, fetchImpl, fuseFactory, fuseCalls, navigated, fetchCount: () => fetchCalls };
}

/** 触发一次输入（设值 + input 事件；异步检索让出微任务） */
async function typeQuery(doc, value) {
    const input = doc.getElementById('mfSearchInput');
    input.value = value;
    input.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 0));
}

{
    const { initSearchOverlay } = await import(pathToFileURL(OVERLAY_ENGINE).href);

    // 挂点缺失 → null 降级
    const bare = new JSDOM('<!DOCTYPE html><html><body><p>no overlay here</p></body></html>',
        { url: 'http://localhost/' });
    check('MFO-1 缺挂点时 init 返回 null（静默降级）',
        initSearchOverlay(bare.window.document, bare.window, { indexUrl: INDEX_URL }) === null);

    // indexUrl 缺失 → null（params 降级：图标回落链接）
    const noUrl = installOverlay({ records: [] });
    check('MFO-2 indexUrl 缺失时 init 返回 null',
        initSearchOverlay(noUrl.doc, noUrl.dom.window, {}) === null);

    // 开 / 关：hidden、焦点、body 锁
    const o = installOverlay({ records: [] });
    const overlay = initSearchOverlay(o.doc, o.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: o.fetchImpl, fuseFactory: o.fuseFactory,
        navigate: (u) => o.navigated.push(u),
    });
    const overlayEl = o.doc.getElementById('mfSearchOverlay');
    check('MFO-3 初始 hidden（无 JS 不可见，no-js 基线）', overlayEl.hasAttribute('hidden'));
    const link = o.doc.querySelector('.mf-search-link');
    link.focus();
    overlay.open();
    check('MFO-4 open：去 hidden + 输入框获焦 + body 滚动锁',
        !overlayEl.hasAttribute('hidden')
        && o.doc.activeElement === o.doc.getElementById('mfSearchInput')
        && o.doc.body.style.overflow === 'hidden');
    overlay.close();
    check('MFO-5 close：回 hidden + 焦点还焦触发器 + body 解锁',
        overlayEl.hasAttribute('hidden')
        && o.doc.activeElement === link
        && o.doc.body.style.overflow !== 'hidden');

    // 图标点击：preventDefault + 打开（no-js 时它是普通链接）
    const c = installOverlay({ records: [] });
    initSearchOverlay(c.doc, c.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: c.fetchImpl, fuseFactory: c.fuseFactory, navigate: () => {},
    });
    const ev = new c.dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    c.doc.querySelector('.mf-search-link').dispatchEvent(ev);
    check('MFO-6 点击图标 preventDefault 并打开浮层',
        ev.defaultPrevented && !c.doc.getElementById('mfSearchOverlay').hasAttribute('hidden'));

    // 三路关闭：Esc / backdrop / 关闭按钮
    for (const [name, act] of [
        ['Esc', (doc, win) => doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))],
        ['backdrop', (doc) => doc.querySelector('.mf-search-backdrop').dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }))],
        ['关闭按钮', (doc) => doc.querySelector('.mf-search-close').dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }))],
        ['选中结果', (doc) => {
            const ul = doc.getElementById('mfSearchResults');
            ul.innerHTML = '<li class="mf-search-item"><a href="/x/">t</a></li>';
            ul.querySelector('a').dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
        }],
    ]) {
        const x = installOverlay({ records: [] });
        initSearchOverlay(x.doc, x.dom.window, {
            indexUrl: INDEX_URL, fetchImpl: x.fetchImpl, fuseFactory: x.fuseFactory, navigate: () => {},
        }).open();
        act(x.doc, x.dom.window);
        check(`MFO-7 ${name} 关闭浮层`, x.doc.getElementById('mfSearchOverlay').hasAttribute('hidden'));
    }

    // 检索：懒 fetch（仅一次）→ fuse 配置 parity 字面量 → 渲染结果
    const r = installOverlay({
        records: [{ title: 'T1', permalink: '/p1/', summary: 'S1', content: 'C1' }],
        fuseImpl: { search: () => [{ item: { title: '命中标题', permalink: '/hit/', summary: '命中摘要' } }] },
    });
    initSearchOverlay(r.doc, r.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: r.fetchImpl, fuseFactory: r.fuseFactory,
        navigate: (u) => r.navigated.push(u),
    }).open();
    check('MFO-8 打开时不预拉索引（懒加载）', r.fetchCount() === 0);
    await typeQuery(r.doc, 'docker');
    check('MFO-9 首次输入才 fetch 索引，且只 fetch 一次',
        r.fetchCount() === 1, `got ${r.fetchCount()}`);
    const opts = r.fuseCalls[0] && r.fuseCalls[0].options;
    check('MFO-10 fuse 配置与快照逐字一致（keys/distance/threshold/ignoreLocation）',
        !!opts && JSON.stringify(opts.keys) === JSON.stringify(['title', 'permalink', 'summary', 'content'])
        && opts.distance === 100 && opts.threshold === 0.4 && opts.ignoreLocation === true,
        `got ${JSON.stringify(opts)}`);
    await typeQuery(r.doc, 'docker2');
    check('MFO-11 索引缓存：第二次输入不再 fetch', r.fetchCount() === 1);
    const items = r.doc.querySelectorAll('#mfSearchResults li');
    const first = items[0];
    check('MFO-12 结果渲染：li + 标题 + 摘要 + 链接（契约结构）',
        items.length === 1 && first.querySelector('a').getAttribute('href') === '/hit/'
        && first.textContent.includes('命中标题') && first.textContent.includes('命中摘要'),
        `got ${r.doc.getElementById('mfSearchResults').innerHTML.slice(0, 120)}`);

    // 空态 / 错误态
    const e = installOverlay({ records: [], fuseImpl: { search: () => [] } });
    initSearchOverlay(e.doc, e.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: e.fetchImpl, fuseFactory: e.fuseFactory, navigate: () => {},
    }).open();
    await typeQuery(e.doc, 'nothing');
    check('MFO-13 空结果显示空态文案',
        !e.doc.querySelector('.mf-search-empty').hasAttribute('hidden')
        && e.doc.querySelectorAll('#mfSearchResults li').length === 0);

    // 拉取失败：错误态可见、**空态保持隐藏**（两句同时出现会误导——换词修不了网络）
    const f = installOverlay({ fetchFails: true });
    initSearchOverlay(f.doc, f.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: f.fetchImpl, fuseFactory: f.fuseFactory, navigate: () => {},
    }).open();
    await typeQuery(f.doc, 'docker');
    check('MFO-14 索引拉取失败：错误态可见且空态隐藏（互斥）',
        !f.doc.querySelector('.mf-search-error').hasAttribute('hidden')
        && f.doc.querySelector('.mf-search-empty').hasAttribute('hidden')
        && f.doc.querySelectorAll('#mfSearchResults li').length === 0);

    // 非 ok 响应同样走错误态
    const nok = installOverlay({});
    initSearchOverlay(nok.doc, nok.dom.window, {
        indexUrl: INDEX_URL,
        fetchImpl: async () => ({ ok: false, json: async () => [] }),
        fuseFactory: nok.fuseFactory, navigate: () => {},
    }).open();
    await typeQuery(nok.doc, 'docker');
    check('MFO-14b 索引响应非 ok 也显示错误态',
        !nok.doc.querySelector('.mf-search-error').hasAttribute('hidden'));

    // 非数组 JSON（索引损坏）同样走错误态
    const bad = installOverlay({});
    initSearchOverlay(bad.doc, bad.dom.window, {
        indexUrl: INDEX_URL,
        fetchImpl: async () => ({ ok: true, json: async () => ({ not: 'an array' }) }),
        fuseFactory: bad.fuseFactory, navigate: () => {},
    }).open();
    await typeQuery(bad.doc, 'docker');
    check('MFO-14c 索引损坏（非数组 JSON）也显示错误态',
        !bad.doc.querySelector('.mf-search-error').hasAttribute('hidden'));

    // Enter → 首条结果导航
    const n = installOverlay({
        records: [],
        fuseImpl: { search: () => [{ item: { title: 'A', permalink: '/first/', summary: 's' } }] },
    });
    initSearchOverlay(n.doc, n.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: n.fetchImpl, fuseFactory: n.fuseFactory,
        navigate: (u) => n.navigated.push(u),
    }).open();
    await typeQuery(n.doc, 'a');
    n.doc.getElementById('mfSearchInput').dispatchEvent(
        new n.dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    check('MFO-15 Enter 导航到首条结果', n.navigated.length === 1 && n.navigated[0] === '/first/',
        `got ${JSON.stringify(n.navigated)}`);

    // Tab 困排（aria-modal 的承诺）
    const tp = installOverlay({ records: [] });
    initSearchOverlay(tp.doc, tp.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: tp.fetchImpl, fuseFactory: tp.fuseFactory, navigate: () => {},
    }).open();
    const focusables = () => [...tp.doc.querySelectorAll('.mf-search-panel button, .mf-search-panel input')];
    focusables().pop().focus();
    tp.doc.dispatchEvent(new tp.dom.window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    check('MFO-16 Tab 在面板内困排（末元素再 Tab 回首元素）',
        tp.doc.activeElement === focusables()[0],
        `got ${tp.doc.activeElement && (tp.doc.activeElement.id || tp.doc.activeElement.className)}`);
    // shift+Tab 反向：首元素再 shift+Tab 末元素
    focusables()[0].focus();
    tp.doc.dispatchEvent(new tp.dom.window.KeyboardEvent('keydown',
        { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    check('MFO-16b shift+Tab 反向困排（首元素再 shift+Tab 末元素）',
        tp.doc.activeElement === focusables().pop(),
        `got ${tp.doc.activeElement && (tp.doc.activeElement.id || tp.doc.activeElement.className)}`);
}

// ---- MFO-17..19：滚锁与 inert（引擎在上一块内解构，此处重新导入——ESM 缓存，
//      不会重跑模块副作用；引擎模块本身无顶层副作用）----
{
    const { initSearchOverlay } = await import(pathToFileURL(OVERLAY_ENGINE).href);
    const x = installOverlay({ records: [] });
    Object.defineProperty(x.dom.window, 'scrollY', { value: 640, configurable: true });
    const scrolledTo = [];
    x.dom.window.scrollTo = (_x, y) => scrolledTo.push(y);   // scrollTo(x, y)——记录 y
    initSearchOverlay(x.doc, x.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: x.fetchImpl, fuseFactory: x.fuseFactory,
        navigate: () => {}, supportsInert: false,
    }).open();
    const bs = x.doc.body.style;
    // left/right 兼容 '0' 与 '0px'——jsdom 的 cssstyle 会把 '0' 规范成 '0px'，
    // 真实浏览器两种都接受（等价）
    const zero = (v) => v === '0' || v === '0px';
    check('MFO-17a 打开时滚锁 = overflow:hidden + position:fixed + 负 top + width:100%',
        bs.overflow === 'hidden' && bs.position === 'fixed' && bs.top === '-640px'
        && zero(bs.left) && zero(bs.right) && bs.width === '100%',
        `got overflow=${bs.overflow} position=${bs.position} top=${bs.top} left=${bs.left} right=${bs.right} width=${bs.width}`);
    // 关闭：样式逐项还原 + scrollTo 回原位置（顺序反了会看到页面跳顶再回来）
    x.doc.dispatchEvent(new x.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    check('MFO-17b 关闭时滚锁还原并 scrollTo 回原位',
        bs.overflow !== 'hidden' && bs.position === '' && bs.top === '' && bs.width === ''
        && scrolledTo.length === 1 && scrolledTo[0] === 640,
        `got pos=${bs.position} top=${bs.top} scrolledTo=${JSON.stringify(scrolledTo)}`);
}

// ---- MFO-18：inert 分支（支持时背景钉 inert，不依赖手写困排）----
{
    const { initSearchOverlay } = await import(pathToFileURL(OVERLAY_ENGINE).href);
    const x = installOverlay({ records: [] });
    initSearchOverlay(x.doc, x.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: x.fetchImpl, fuseFactory: x.fuseFactory,
        navigate: () => {}, supportsInert: true,
    }).open();
    const trigger = x.doc.querySelector('.mf-search-link');
    const overlayEl = x.doc.getElementById('mfSearchOverlay');
    trigger.focus();   // 先聚焦触发器，关闭时才有焦点可还（同 MFO-4/5 的约定）
    check('MFO-18a 打开时背景节点被钉 inert（触发器在内、浮层自身不在）',
        trigger.hasAttribute('inert') && !overlayEl.hasAttribute('inert'));
    x.doc.dispatchEvent(new x.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    check('MFO-18b 关闭时 inert 移除（先摘 inert 再还焦，顺序对焦点才回得去）',
        !trigger.hasAttribute('inert') && x.doc.activeElement === trigger);
}

// ---- MFO-19：inert 支持时手写困排不启动（两个机制不同时开）----
{
    const { initSearchOverlay } = await import(pathToFileURL(OVERLAY_ENGINE).href);
    const x = installOverlay({ records: [] });
    initSearchOverlay(x.doc, x.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: x.fetchImpl, fuseFactory: x.fuseFactory,
        navigate: () => {}, supportsInert: true,
    }).open();
    const focusables = () => [...x.doc.querySelectorAll('.mf-search-panel button, .mf-search-panel input')];
    const last = focusables().pop();
    last.focus();
    x.doc.dispatchEvent(new x.dom.window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    check('MFO-19 inert 路径下 Tab 不触发手写循环（焦点留在末元素，困排交给 inert）',
        x.doc.activeElement === last,
        `got ${x.doc.activeElement && (x.doc.activeElement.id || x.doc.activeElement.className)}`);
}

// ---- MFO-20..28：搜索浮层 v2 契约（工单 0090/0091/0092 决议；契约与断言 TDD 出生）----
{
    const { initSearchOverlay } = await import(pathToFileURL(OVERLAY_ENGINE).href);

    // 返回形状：{ open, close }（零消费方的多余键已删，契约文本与实现对齐）
    const shape = installOverlay({ records: [] });
    const api = initSearchOverlay(shape.doc, shape.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: shape.fetchImpl, fuseFactory: shape.fuseFactory,
        navigate: () => {},
    });
    check('MFO-20 返回形状恰为 { open, close }（无多余键）',
        !!api && JSON.stringify(Object.keys(api).sort()) === JSON.stringify(['close', 'open']),
        `got ${api ? JSON.stringify(Object.keys(api)) : 'null'}`);

    // aria-expanded 由引擎在开关时写到触发器节点（不新增主题层脚本）
    const ax = installOverlay({ records: [] });
    const axApi = initSearchOverlay(ax.doc, ax.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: ax.fetchImpl, fuseFactory: ax.fuseFactory,
        navigate: () => {},
    });
    const trigger = ax.doc.querySelector('.mf-search-link');
    axApi.open();
    const expandedOpen = trigger.getAttribute('aria-expanded');
    axApi.close();
    const expandedClose = trigger.getAttribute('aria-expanded');
    check('MFO-21 引擎在 open/close 时给触发器写 aria-expanded=true/false',
        expandedOpen === 'true' && expandedClose === 'false',
        `open=${expandedOpen} close=${expandedClose}`);

    const TWO = [
        { item: { title: 'A', permalink: '/a/', summary: 'sa' } },
        { item: { title: 'B', permalink: '/b/', summary: 'sb' } },
    ];
    const sel = installOverlay({ records: [], fuseImpl: { search: () => TWO } });
    initSearchOverlay(sel.doc, sel.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: sel.fetchImpl, fuseFactory: sel.fuseFactory,
        navigate: (u) => sel.navigated.push(u),
    }).open();
    await typeQuery(sel.doc, 'q');
    const selInput = sel.doc.getElementById('mfSearchInput');
    const selUl = sel.doc.getElementById('mfSearchResults');
    const lis = () => [...selUl.querySelectorAll('li')];
    const press = (key) => selInput.dispatchEvent(new sel.dom.window.KeyboardEvent(
        'keydown', { key, bubbles: true, cancelable: true }));

    press('ArrowDown');
    check('MFO-22 ArrowDown 选中首条：li id/role/aria-selected + input aria-activedescendant + ul role',
        lis().length === 2 && !!lis()[0].id
        && lis()[0].getAttribute('role') === 'option'
        && lis()[0].getAttribute('aria-selected') === 'true'
        && selInput.getAttribute('aria-activedescendant') === lis()[0].id
        && selUl.getAttribute('role') === 'listbox',
        `got ${selUl.innerHTML.slice(0, 160)}`);

    press('ArrowUp');
    check('MFO-23 clamp 到顶：ArrowUp 从首条不改变选中',
        selInput.getAttribute('aria-activedescendant') === lis()[0].id
        && lis()[0].getAttribute('aria-selected') === 'true');

    press('ArrowDown');
    check('MFO-24 ArrowDown 移到第二条且互斥（首条 aria-selected=false）',
        selInput.getAttribute('aria-activedescendant') === lis()[1].id
        && lis()[1].getAttribute('aria-selected') === 'true'
        && lis()[0].getAttribute('aria-selected') === 'false');

    let clampedAtEnd = true;
    for (let i = 0; i < 3; i += 1) {
        press('ArrowDown');
        if (selInput.getAttribute('aria-activedescendant') !== lis()[1].id) { clampedAtEnd = false; }
    }
    check('MFO-25 clamp 到底：连续 ArrowDown 始终停在末条（不循环回首条）',
        clampedAtEnd, `got ${selInput.getAttribute('aria-activedescendant')}`);

    press('Enter');
    check('MFO-26 Enter 导航选中项（非首条）',
        sel.navigated.length === 1 && sel.navigated[0] === '/b/',
        `got ${JSON.stringify(sel.navigated)}`);

    // 重检索 / close 清空选中索引
    const clr = installOverlay({ records: [], fuseImpl: { search: () => TWO } });
    const clrApi = initSearchOverlay(clr.doc, clr.dom.window, {
        indexUrl: INDEX_URL, fetchImpl: clr.fetchImpl, fuseFactory: clr.fuseFactory,
        navigate: () => {},
    });
    clrApi.open();
    await typeQuery(clr.doc, 'q');
    const clrInput = clr.doc.getElementById('mfSearchInput');
    clrInput.dispatchEvent(new clr.dom.window.KeyboardEvent('keydown',
        { key: 'ArrowDown', bubbles: true, cancelable: true }));
    const hadSelection = !!clrInput.getAttribute('aria-activedescendant');
    await typeQuery(clr.doc, 'q2');
    check('MFO-27 重检索（input 事件）清空选中索引',
        hadSelection && !clrInput.getAttribute('aria-activedescendant')
        && ![...clr.doc.querySelectorAll('#mfSearchResults li')]
            .some((li) => li.getAttribute('aria-selected') === 'true'),
        `had=${hadSelection} active=${clrInput.getAttribute('aria-activedescendant')}`);

    clrInput.dispatchEvent(new clr.dom.window.KeyboardEvent('keydown',
        { key: 'ArrowDown', bubbles: true, cancelable: true }));
    const hadBeforeClose = !!clrInput.getAttribute('aria-activedescendant');
    clrApi.close();
    check('MFO-28 close 清空选中索引',
        hadBeforeClose && !clrInput.getAttribute('aria-activedescendant'),
        `had=${hadBeforeClose} active=${clrInput.getAttribute('aria-activedescendant')}`);
}

// ---- MFO-29：fuse 懒加载（2026-12 性能批；契约见引擎 loadFuse docstring）----
// 全站 bundle 不再含 fuse，首次检索才插 <script src=fuseUrl>；加载失败必须
// 落到错误态（不能静默——用户输入后毫无反应是最差体验）。
{
    const { initSearchOverlay } = await import(pathToFileURL(OVERLAY_ENGINE).href);
    const FUSE_URL = '/mapleFlow/assets/js/fuse.bundle.js';
    const x = installOverlay({ records: [{ title: 'A', permalink: '/a.html', summary: 's', content: 'c' }] });
    // 不注入 fuseFactory，且 jsdom 的 win 上没有 Fuse → 走 loadFuse
    const api = initSearchOverlay(x.doc, x.dom.window, {
        indexUrl: INDEX_URL, fuseUrl: FUSE_URL, fetchImpl: x.fetchImpl, navigate: () => {},
    });
    api.open();
    await typeQuery(x.doc, 'kube');
    const injected = [...x.doc.head.querySelectorAll('script')]
        .find((s) => s.getAttribute('src') === FUSE_URL);
    check('MFO-29 无 win.Fuse 时首次检索插入 fuse <script>（懒加载，src 来自注入 URL）',
        !!injected,
        `scripts=${[...x.doc.head.querySelectorAll('script')].map((s) => s.getAttribute('src'))}`);

    // 模拟加载失败：触发 script 的 error 事件 → reject → 错误态可见
    if (injected) { injected.dispatchEvent(new x.dom.window.Event('error')); }
    await new Promise((r) => setTimeout(r, 0));
    const errEl = x.doc.querySelector('.mf-search-error');
    check('MFO-29b fuse 加载失败落到错误态（不静默）',
        !!errEl && !errEl.hasAttribute('hidden'),
        `errorHidden=${errEl ? errEl.hasAttribute('hidden') : 'no el'}`);

    // 失败后再输入不应重复插 script（缓存 rejected promise，不叠加请求）
    await typeQuery(x.doc, 'kube2');
    const scriptCount = [...x.doc.head.querySelectorAll('script')]
        .filter((s) => s.getAttribute('src') === FUSE_URL).length;
    check('MFO-29c 失败后重试不重复插 script（fusePromise 缓存）',
        scriptCount === 1, `count=${scriptCount}`);
}

finish();
