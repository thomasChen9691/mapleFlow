# MapleFlow 部署上线指南（Cloudflare Pages + mapleflow.site）

> 本文基于对项目全量源码的通读，以及 Cloudflare 官方文档（2026-11 核实）写成。
> 状态：**方案文档，尚未改动任何代码或 DNS**。所有改动需你确认后再执行。

---

## 1. 一句话结论

你的站点是**纯静态 Hugo 站**（`backend/` 目录为空，没有任何服务端逻辑），所以完全不需要买服务器。用 **Cloudflare Pages 连接 GitHub 仓库自动构建 + 绑定 `mapleflow.site`**，可以把成本压到**每月 ¥0 增量**（域名年费你已付，是唯一支出）。

但上线前有一组**必须处理的硬编码**：现在生产地址是 `https://thomasChen9691.github.io/mapleFlow/`，全项目多处写死了 `/mapleFlow/` 子路径。换成根域名后，这些必须同步改，否则 CI 测试会红、线上链接会错。本文第 6 节给出精确清单。

---

## 2. 现状诊断（读完项目后的事实）

| 项目 | 现状 | 对部署的影响 |
|------|------|--------------|
| 站点性质 | Hugo 0.167 (extended) + 仓内第一方主题 maplemod；纯静态 | 无后端，天然适合 Pages |
| 服务端组件 | `backend/` 空目录；ADR-0003 的"后端"只是只读镜像概念 | **不需要任何服务器** |
| 当前托管 | GitHub Actions (`ci-cd.yml`) 构建 → 推 `gh-pages` 分支 → GitHub Pages | 可保留作备份，见第 4 节 |
| 生产 baseURL | `https://thomasChen9691.github.io/mapleFlow/`（`config.production.toml`） | 必须改 |
| URL 形态 | `uglyURLs = true`，页面是 `/about.html`、`/products.html` | 保持不变，Cloudflare Pages 完全兼容 |
| 构建权威命令 | `hugo --gc --minify --cleanDestinationDir --config hugo.toml,config.production.toml` | Cloudflare 必须照抄，不能用默认 `hugo` |
| 质量门禁 | `npm test` + 3 个 Python 断言套件 + 零 WARN + 无 localhost 泄漏 | 建议继续跑，见 7.3 |
| 内容状态 | `about.md`、`products.yaml`、`socialIcons` 仍是测试/占位数据 | **上线软阻断**，见 6.5 |

---

## 3. 部署方案对比

| 方案 | 服务器 | 增量成本 | 国内访问 | 改动量 | 自动部署 | 结论 |
|------|--------|----------|----------|--------|----------|------|
| **A. Cloudflare Pages 直连 GitHub** | 无 | ¥0 | Cloudflare CDN，较稳 | 中（改 baseURL + 断言） | push 即部署 | ✅ **推荐** |
| B. 保留 GitHub Pages + 域名 CNAME | 无 | ¥0 | github.io，国内偏慢且不稳 | 小（仅 DNS） | 已有 | ⚠️ 可用但体验差 |
| C. GitHub Pages 源 + CF Worker 反代 | 无 | ¥0 | CDN 加速 | 大（要写 Worker） | 复杂 | ❌ 不值得 |

**选 A 的理由**：域名已在 Cloudflare（zone 满足 apex 绑定前提），控制台连 GitHub 后自带 CDN、免费 SSL、500 次/月构建额度——对一个博客绰绰有余。GitHub Pages 的国内访问波动是长期痛点，迁移后一并解决。

---

## 4. 旧站（GitHub Pages）去留对比与建议

你让我对比后给建议，这里说清楚：

| 选项 | 好处 | 代价 | 适用场景 |
|------|------|------|----------|
| **保留作备份镜像** | 零成本多一个入口；DNS/证书出问题时有退路；回滚只需改 DNS | 两个域名并存；`canonical` 已指向新域名，SEO 重复风险可控但不为零 | 切换初期 |
| 停用 GitHub Pages | 单一入口干净；彻底避免重复内容 | 失去即时回滚入口；需改 workflow 关 deploy | 稳定运行后 |
| 立即删除 gh-pages 分支 | 最彻底 | 破坏回滚能力，且无人要求 | 不推荐 |

**我的建议：分两步走。**

1. **上线后保留 7–30 天**。因为改了 baseURL 后，CI 仍会把产物推到 `gh-pages`，那些页面的 `canonical` 和所有链接都会指向 `mapleflow.site`——等于自动变成"跳板镜像"，不会造成实质 SEO 重复，还白送一个回滚入口。
2. **确认新站稳定后停用**。在仓库 `Settings → Pages` 把 Source 改为 None，并在 `ci-cd.yml` 里禁用 `deploy` job（或加条件开关）。**不要删 `gh-pages` 分支**，留作历史快照。

这样风险最低，且全程零成本。

---

## 5. 成本清单

| 项目 | 费用 | 说明 |
|------|------|------|
| 域名 `mapleflow.site` | 已付年费 | 你的唯一支出 |
| Cloudflare Pages | ¥0 | Free 层：**500 次构建/月**、100 个自定义域名、20,000 文件、单文件 ≤25MiB |
| 全球 CDN 流量 | ¥0 | Free 层未列带宽计费上限 |
| SSL 证书 | ¥0 | Universal SSL 自动签发 |
| 服务器 | ¥0 | 纯静态，无需服务器 |

**结论：域名续费之外，边际成本为 ¥0/月。**

---

## 6. 上线前必改清单（代码侧，按序执行，每步验证）

> 这一节是**改代码的清单**，本阶段先不改。你确认后我按此逐项执行、逐项验证、逐项提交。

### 6.1 生产 baseURL（P0）

**原因**：Cloudflare Pages 绑定根域名后，站点在 `https://mapleflow.site/` 根路径，不再是 `/mapleFlow/` 子路径。baseURL 是 canonical、OG、绝对链接的唯一来源，必须一致。

**改**：`config.production.toml:2`

```toml
# 改前
baseURL = "https://thomasChen9691.github.io/mapleFlow/"
# 改后
baseURL = "https://mapleflow.site/"
```

不要动同文件里的 `relativeURLs = false`、`uglyURLs = true`、`canonifyURLs = false`、`absoluteURLs = false`——这些是项目纪律，保持原样。

**验证**：本地跑一次生产构建（见 6.6），产物中不应再出现 `github.io/mapleFlow`。

---

### 6.2 robots.txt 站点地图（P0）

**原因**：硬编码了旧域名，不改会指向失效地址。

**改**：`static/robots.txt:4`

```
改前：Sitemap: https://thomasChen9691.github.io/mapleFlow/sitemap.xml
改后：Sitemap: https://mapleflow.site/sitemap.xml
```

**验证**：构建后 `public/robots.txt` 内容正确。

---

### 6.3 测试断言里的子路径（P0，共 8 处硬编码）

**原因**：这些测试断言写死了 `/mapleFlow/`，baseURL 改根路径后必然失败，CI 门禁会红。注意：`re.sub(r'^/(mapleFlow/)?', ...)` 这类**正则兼容写法不用改**（它同时吃有无子路径两种形态），只改下面这些**字面量断言**。

| 文件 | 行 | 改前 | 改后 |
|------|----|------|------|
| `tests/assert_search.mjs` | 34 | `'/mapleFlow/search.html'` | `'/search.html'` |
| `tests/assert_search.mjs` | 117 | `http://localhost/mapleFlow/search.html` | `http://localhost/search.html` |
| `tests/assert_search.mjs` | 118 | `'/mapleFlow/search.html'` | `'/search.html'` |
| `tests/assert_search.mjs` | 124 | `http://localhost/mapleFlow/search.html` | `http://localhost/search.html` |
| `tests/assert_search.mjs` | 154 | `'/mapleFlow/index.json'` | `'/index.json'` |
| `tests/assert_site_contracts.py` | 1654 | `"/mapleFlow/search.html"` | `"/search.html"` |
| `tests/assert_site_contracts.py` | 1656 | `"/mapleFlow/index.json"` | `"/index.json"` |
| `tests/assert_sop_pipeline.py` | target 行 | `"/mapleFlow/posts/%s.html"` | `"/posts/%s.html"` |

同时更新相关注释（如 `assert_site_contracts.py:1639`、`assert_search.mjs:34` 的行尾注释）里"生产子路径"的描述——注释不影响运行，但避免误导后续维护。

**验证**：`npm test` 与 `python3 tests/assert_site_contracts.py`、`python3 tests/assert_sop_pipeline.py` 全绿。

---

### 6.4 CI workflow 的联动（P1）

**原因**：`ci-cd.yml` 的 verify job 会跑上述测试，改完后自然通过；`deploy` job 仍推 gh-pages——这与第 4 节"保留备份"策略一致，**上线初期不用改**。等你决定停用时，再把 `deploy` job 的 `if` 条件改为 `false` 或删掉该 job。

**验证**：push 后 Actions 全绿。

---

### 6.5 占位内容（P1，上线软阻断）

**原因**：这些是测试占位值，直接上线会让访客看到假数据，损害专业形象。这不是技术问题，但"部署上线"必须先过这关。

| 位置 | 当前占位 | 需要改成 |
|------|----------|----------|
| `content/about.md:33,107` | `demo@example.com` | 你的真实邮箱 |
| `content/about.md` 其他处 | 测试用户 / 测试公司 A·B 等 | 真实简历信息（文件内有 `TEST` 注释标注） |
| `hugo.toml:60,166` | `mailto:demo@example.com` | 真实邮箱 |
| `data/products.yaml` 5 条 | `https://example.com/mock/...` | 真实领取/购买链接；若暂无，把 `listed` 改为 `false` 且 `buy_url` 留空（显示"即将上架"） |

⚠️ `products.yaml` 的 `listed` 与 `buy_url` 有成对约束：**`listed: true` 必须配非空真实 `buy_url`，否则构建失败**。所以没有真实链接时，正确做法是 `listed: false` + `buy_url: ""`，而不是删掉 `buy_url`。

**验证**：构建零 WARN；页面无 `example.com`、`TEST`、`测试用户` 字样。

---

### 6.6 本地生产构建验证（必做）

```bash
cd /Users/cxt/Projects/mapleFlow
hugo --gc --minify --cleanDestinationDir --config hugo.toml,config.production.toml
# 三个断言必须无输出
grep -r "localhost:1313" public/
grep -r "github.io/mapleFlow" public/
grep -r "example.com/mock" public/
```

---

## 7. Cloudflare Pages 控制台配置（分步，逐步验证）

### 7.1 前置：确认域名 NS 在 Cloudflare

`mapleflow.site` 是在 Cloudflare 购买的，NS 默认已指向 Cloudflare。
**验证**：Cloudflare Dashboard → 选 `mapleflow.site` → DNS → 看到 NS 记录且状态为"活动"。

> 若 NS 不在 Cloudflare：apex 根域名无法直接绑定 Pages，需先按官方流程把 NS 迁到 Cloudflare（会在域名注册商处修改，生效需数小时）。

### 7.2 创建 Pages 项目并连接 GitHub

1. Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. 授权 GitHub，选仓库 `thomasChen9691/mapleFlow`
3. **Production branch**: `main`
4. **是否保留 GitHub Actions**：保留。Cloudflare Pages 负责部署，GitHub Actions 继续做测试门禁（两者并行，互不冲突）。

**验证**：出现项目页，且有一次初始构建记录。

### 7.3 构建设置（关键，填错就白屏）

| 设置项 | 值 | 为什么 |
|--------|-----|--------|
| Framework preset | Hugo（或 None） | 仅作预设，会被下面的自定义命令覆盖 |
| Build command | `hugo --gc --minify --cleanDestinationDir --config hugo.toml,config.production.toml` | **必须用双配置**，否则 baseURL 是 localhost，全站链接错乱 |
| Build output directory | `public` | Hugo 默认产物目录 |
| Root directory | 留空（仓库根） | 项目没有 monorepo 结构 |
| Environment variable `HUGO_VERSION` | `0.167.0` | 与 CI、本机对齐，避免版本差异导致产物漂移 |

⚠️ **不要**按 Hugo 官方指南加 `-b $CF_PAGES_URL`。本项目 baseURL 由 `config.production.toml` 唯一提供，`$CF_PAGES_URL` 在绑定自定义域名时是 `*.pages.dev` 地址，加 `-b` 反而会把链接指错。

**验证**：构建日志出现 `hugo` 命令与 `Build completed`，无 WARN/Error，产物含 `index.html`、`search.html`、`index.json`、`sitemap.xml`。

### 7.4 关于测试门禁（两种做法，选一）

- **简单版（推荐起步）**：Cloudflare Pages 只做构建部署，测试继续由 GitHub Actions 把关。代价：门禁与部署并行，理论上存在"测试失败但站点已更新"的短窗口。个人博客可接受。
- **严格版**：把测试塞进 Pages 构建命令：
  ```
  npm ci --ignore-scripts && npm test && python3 tests/assert_harness.py && python3 tests/assert_site_contracts.py && python3 tests/assert_sop_pipeline.py && hugo --gc --minify --cleanDestinationDir --config hugo.toml,config.production.toml
  ```
  代价：构建变慢，且需确认 Cloudflare 构建镜像里有 `python3`（User 环境有，CI 有，CF 镜像请先在部署日志确认）。建议先跑简单版，稳定后再决定是否收紧。

### 7.5 绑定自定义域名

1. 项目 → **Custom domains** → **Set up a domain**
2. 输入 `mapleflow.site` → Continue
3. 因域名 zone 已在 Cloudflare，Cloudflare 会**自动创建 CNAME 记录并签发证书**
4. 建议同时绑 `www.mapleflow.site`，然后用 Bulk Redirect 把 www 301 到 apex（统一入口，利于 SEO）

**验证**：Custom domains 列表里域名状态为"Active"，SSL 显示已签发。

---

## 8. DNS 记录参考（Cloudflare 自动建，此处核对用）

| Type | Name | Content | Proxy | 说明 |
|------|------|---------|-------|------|
| CNAME | `mapleflow.site` | `<你的项目>.pages.dev` | Proxied（橙云） | apex 用 CNAME flattening，Cloudflare 支持 |
| CNAME | `www` | `<你的项目>.pages.dev` | Proxied | 可选，配合 301 到 apex |

⚠️ **必须先走 7.5 的绑定流程，再手动加记录**。官方明确：只手工加 CNAME 而不在 Pages 里关联域名，会导致 522 错误。

---

## 9. 验证清单（上线验收）

**构建产物层**（本地，改完代码后）：

```bash
hugo --gc --minify --cleanDestinationDir --config hugo.toml,config.production.toml
grep -r "localhost:1313" public/          # 应无输出
grep -r "github.io/mapleFlow" public/     # 应无输出
grep -r "example.com/mock" public/        # 应无输出
```

**线上层**（DNS 生效后）：

```bash
curl -I https://mapleflow.site/                    # 期望 200
curl -s https://mapleflow.site/ | grep -o 'canonical[^>]*'   # 期望 https://mapleflow.site/...
curl -I https://mapleflow.site/index.json          # 搜索索引，期望 200
curl -I https://mapleflow.site/sitemap.xml         # 期望 200
curl -I https://mapleflow.site/about.html          # uglyURLs 页面，期望 200
curl -I https://mapleflow.site/posts/              # 文章列表，期望 200
```

**浏览器层**：首页样式正常、搜索可用（`/search.html` 能拉到 `index.json`）、深浅色切换正常、`about.html` 无占位文字。

**常见失败原因**：

| 现象 | 原因 | 修法 |
|------|------|------|
| 整页无样式 | build command 用了默认 `hugo`，baseURL 是 localhost | 改用 7.3 的双配置命令 |
| 链接指向 `*.pages.dev` | 加了 `-b $CF_PAGES_URL` | 删掉 `-b`，用 config.production.toml |
| 522 错误 | 只加 DNS 没在 Pages 关联域名 | 走 7.5 绑定流程 |
| 证书不签发 | zone 有 CAA 记录限制 CA | 按官方文档放行 letsencrypt / pki.goog / ssl.com |
| CI 门禁红 | 6.3 的断言没改全 | 逐条对照表格改字面量 |
| 构建超 20 分钟 | Free 层单次构建上限 20 分钟 | 本项目远低于此，若触发说明命令有误 |

---

## 10. 回滚方案

1. **最快**：Cloudflare Dashboard → Pages 项目 → **Deployments** → 选历史版本 → **Roll back to this deployment**（保留最近 100 次 + 30 天）。
2. **DNS 层**：把 `mapleflow.site` 的 CNAME 指回 GitHub Pages（`thomasChen9691.github.io`）——前提是第 4 节的 gh-pages 备份仍在运行。
3. **代码层**：`git revert` 对应提交 → push → 两边自动重建。

> Free 层回滚限制：部署只保留 30 天，且最近 100 次之外会被清理。重要版本可在本地 `git tag` 留存。

---

## 11. 上线操作顺序总表（checklist）

| # | 动作 | 谁做 | 状态 |
|---|------|------|------|
| 1 | 改 baseURL → `https://mapleflow.site/` | 我（待确认） | ⬜ |
| 2 | 改 robots.txt sitemap | 我（待确认） | ⬜ |
| 3 | 改 8 处测试断言字面量 + 注释 | 我（待确认） | ⬜ |
| 4 | 替换占位内容（about / products / email） | 你提供真实信息，我改 | ⬜ |
| 5 | 本地生产构建 + 三项 grep 验证 | 我 | ⬜ |
| 6 | commit（ASCII 英文 message，不 push） | 我 | ⬜ |
| 7 | 你 push 到 main | 你 | ⬜ |
| 8 | Cloudflare 创建 Pages 项目、连 GitHub | 你（控制台） | ⬜ |
| 9 | 填构建命令、output、HUGO_VERSION | 你（控制台） | ⬜ |
| 10 | 绑定 `mapleflow.site` + `www` | 你（控制台） | ⬜ |
| 11 | DNS 生效 + 第 9 节验收 | 你 + 我 | ⬜ |
| 12 | 观察 7–30 天后决定是否停用 GitHub Pages | 你 | ⬜ |

---

## 附：资料来源（2026-11 核实）

- Cloudflare Pages Hugo 部署指南：`https://developers.cloudflare.com/pages/framework-guides/deploy-a-hugo-site/`
- Free 层额度：`https://developers.cloudflare.com/pages/platform/limits/`
- 自定义域名与 apex DNS：`https://developers.cloudflare.com/pages/configuration/custom-domains/`
