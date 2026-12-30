+++
title = "产品 & 资源"
description = "n8n / Dify 工作流、SRE 学习文档与面试题库。所有资源均为可下载的数字内容，支持微信 / 支付宝付款。"
draft = false
layout = "single"
# 正文自带 .mf-hero（眉标 + h1 + 导语）——模板页头会与它叠成两个大标题，
# 且「N 分钟 · N 字 · 作者」对产品页没有意义（读取点：_default/single.html）
hidePageHeader = true
+++

<!-- 本页产品列表由 data/products.yaml 驱动（术语：产品，见 CONTEXT.md）：新增、下架、改价只改那个文件，本页无需改动。
     上架状态由 listed 字段显式标记（必填，无缺省）：listed: false 显示禁用的「即将上架」。
     拿到真实商品页地址后：填 buy_url 并将 listed 改为 true——两个字段必须同时改
     （契约由产品状态模块执法，违反则构建失败，见 ADR-0004）。 -->

<div class="mf-hero">
  <p class="mf-eyebrow">Resources</p>
  <h1 class="mf-rise">能直接用在生产环境里的运维资产</h1>
  <p class="mf-lede mf-rise d1">
    工作流模板、体系化文档与面试题库。每一份都来自真实环境：跑过、改过、踩过坑，不是拼凑出来的资料包。
  </p>
</div>

<section class="mf-section">
  <div class="mf-section-head">
    <h2>三种交付形态</h2>
    <span class="mf-count">先看清拿到的是什么</span>
  </div>
  <div class="mf-forms">
    <div class="mf-form reveal">
      <span class="mf-form-idx">01 / WORKFLOW</span>
      <h3>工作流</h3>
      <p>可直接导入 n8n / Dify 的流程文件，附配置说明与踩坑记录。改几个参数就能跑，不用从零搭。</p>
    </div>
    <div class="mf-form reveal">
      <span class="mf-form-idx">02 / DOCUMENT</span>
      <h3>文档</h3>
      <p>体系化笔记与方法论，Markdown 与 PDF 双格式。按主题分章，可离线、可检索、可打印。</p>
    </div>
    <div class="mf-form reveal">
      <span class="mf-form-idx">03 / BANK</span>
      <h3>题库</h3>
      <p>按主题分组的面试题与参考答案，含排查思路而非只给结论。购买后持续更新。</p>
    </div>
  </div>
</section>

<section class="mf-section">
  <div class="mf-section-head">
    <h2>全部资源</h2>
    <span class="mf-count">按形态与价格筛选</span>
  </div>
  {{< product-index >}}
</section>

<section class="mf-section">
  <div class="mf-section-head">
    <h2>怎么拿到</h2>
  </div>
  <div class="mf-forms">
    <div class="mf-form reveal">
      <span class="mf-form-idx">01</span>
      <h3>挑资源</h3>
      <p>按形态和价格筛选，看版本、篇幅与最近更新时间，决定要不要。</p>
    </div>
    <div class="mf-form reveal">
      <span class="mf-form-idx">02</span>
      <h3>付款</h3>
      <p>跳转面包多页面用微信 / 支付宝付款。本站不接触你的支付信息，也没有任何商户密钥。</p>
    </div>
    <div class="mf-form reveal">
      <span class="mf-form-idx">03</span>
      <h3>拿文件</h3>
      <p>付款后面包多自动发送下载链接，数字内容即时到账，不需要人工发邮件。</p>
    </div>
  </div>
</section>

<section class="mf-section">
  <div class="mf-section-head">
    <h2>交付说明</h2>
  </div>
  <div class="mf-cta-band reveal">
    <div>
      <h2>关于更新、退款与授权</h2>
      <ul class="contact-list">
        <li><strong>版本与更新</strong>：每个资源独立版本，列表中的「更新」日期即最后一次修订时间。文档与题库类资源购买后可免费获取后续更新。</li>
        <li><strong>授权范围</strong>：个人使用与团队内部使用均可，请勿二次转售或公开发布。以商品页说明为准。</li>
        <li><strong>问题反馈</strong>：内容有误或跑不通，发邮件说明环境与报错信息，核实后修正并推送更新版本。</li>
      </ul>
    </div>
  </div>
</section>
