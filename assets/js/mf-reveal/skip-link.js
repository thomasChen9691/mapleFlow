/**
 * skip-link.js —— 键盘跳过导航的焦点交接（2026-12 可访问性批）
 * ============================================================
 * 【为什么需要这个引擎】
 * 纯锚点 `<a href="#main">` 只保证「页面滚到正文」，**不保证焦点跟过去**：
 * Chrome 实测点击后 activeElement 仍停在这条链接上，用户下一次 Tab 又回到
 * 菜单第一项，skip link 等于白设。所以这里补一次显式 focus。
 *
 * DOM 契约（本 docstring 是定义处）：
 *   读  .mf-skip-link        跳过链接（href 指向正文容器）
 *       目标元素              href 对应的元素，需带 tabindex="-1"（模板已加）
 *   写  目标元素 focus        点击后在下一轮任务里 focus({ preventScroll: true })
 *                            ——preventScroll 是因为浏览器已经完成锚点滚动，
 *                            再滚一次会闪
 *
 * 降级：缺 .mf-skip-link、href 不是页内锚点、目标不存在 → 直接返回（纯锚点
 *   行为不变，no-js 下也是这个路径）。
 *
 * 与 reveal 语义无关，只是共用 app.js 入口以省一次请求（0083 注册缝纪律）。
 * 测试：tests/assert_reveal.mjs（SL-1..3）。
 */
export function initSkipLink(doc) {
    const link = doc.querySelector('.mf-skip-link');
    if (!link) { return; }
    const href = link.getAttribute('href') || '';
    if (!href.startsWith('#') || href.length < 2) { return; }
    let target = null;
    try {
        target = doc.querySelector(href);
    } catch (err) {
        return; // 非法选择器（比如 href 里有特殊字符）——不接管，纯锚点照旧
    }
    if (!target || typeof target.focus !== 'function') { return; }

    link.addEventListener('click', () => {
        // 让浏览器先完成锚点跳转与滚动，再把焦点交给正文
        setTimeout(() => {
            try {
                target.focus({ preventScroll: true });
            } catch (err) {
                target.focus();
            }
        }, 0);
    });
}
