+++
title = "关于我"
description = "运维开发 / SRE 实战派：Kubernetes、CI/CD、可观测性与自动化（MOCK 演示内容，开发完成后替换为真实信息）"
draft = false
layout = "single"
# 独立页不显示「N 分钟 · N 字 · 作者」——那是文章元信息（读取点：single.html）
hideMeta = true
+++

<!-- ============================================================
     MOCK DATA —— 本页为「演示用」模拟内容（非真实信息，2026-11-15）。
     姓名 / 邮箱 / GitHub / 地点 / 公司 / 微信均为 example.com 系列的演示值。
     开发完成后整体替换为真实信息；结构（HTML 标签与 CSS 类名）已调好，只改文字。
     ============================================================ -->

<div class="resume">

  <header class="resume-hero">
    <!-- 头像使用内联 SVG，避免子路径（GitHub Pages 项目站）下的静态资源引用问题 -->
    <svg class="resume-avatar" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="演示头像">
      <defs>
        <linearGradient id="av" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#17648a"/>
          <stop offset="1" stop-color="#7cc4e4"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="60" fill="url(#av)"/>
      <text x="60" y="60" dy=".35em" text-anchor="middle" fill="#ffffff" font-size="44" font-family="sans-serif" font-weight="700">演</text>
    </svg>
    <div class="resume-id">
      <!-- 页面唯一 h1 是模板页头的「关于我」；人名降为 h2（字号由 .resume-id h2 保持原样） -->
      <h2>演示用户</h2>
      <p class="resume-role">高级运维开发工程师 / SRE / DevOps Engineer</p>
      <p class="resume-tagline">把重复的劳动自动化，把不可控的故障变成可观测的指标。</p>
      <ul class="resume-contact">
        <li>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path></svg>
          <a href="mailto:demo@example.com">demo@example.com</a>
        </li>
        <li>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.25 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"></path></svg>
          <a href="https://github.com/example/demo" target="_blank" rel="noopener">github.com/example/demo</a>
        </li>
        <li>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          <span>示例市</span>
        </li>
      </ul>
    </div>
  </header>

  <section class="resume-section" id="skills">
    <h2>核心技能</h2>
    <div class="skills">
      <span class="skill">Kubernetes</span>
      <span class="skill">Docker</span>
      <span class="skill">Helm</span>
      <span class="skill">Ansible</span>
      <span class="skill">CI/CD</span>
      <span class="skill">GitLab CI</span>
      <span class="skill">Jenkins</span>
      <span class="skill">Prometheus</span>
      <span class="skill">Grafana</span>
      <span class="skill">Python</span>
      <span class="skill">Go</span>
      <span class="skill">Shell</span>
      <span class="skill">Linux</span>
      <span class="skill">AIOps</span>
    </div>
  </section>

  <section class="resume-section" id="experience">
    <h2>工作经历</h2>
    <div class="timeline">
      <div class="timeline-item">
        <span class="timeline-dot"></span>
        <div class="timeline-body">
          <p class="timeline-date">2022 — 至今</p>
          <h3>高级运维开发工程师 · 示例科技 A</h3>
          <p>MOCK 演示：负责 Kubernetes 多集群治理、CI/CD 流水线平台化与可观测性体系建设；本段为演示文案，非真实业绩。</p>
        </div>
      </div>
      <div class="timeline-item">
        <span class="timeline-dot"></span>
        <div class="timeline-body">
          <p class="timeline-date">2019 — 2022</p>
          <h3>运维工程师 · 示例科技 B</h3>
          <p>MOCK 演示：负责生产环境稳定性保障、自动化运维平台开发与监控告警治理；本段为演示文案。</p>
        </div>
      </div>
    </div>
  </section>

  <section class="resume-section" id="projects">
    <h2>精选项目 / 文章</h2>
    <div class="projects">
      <a class="project-card" href="posts/sop-ansible-automation-guide.html">
        <h3>Ansible 自动化运维指南</h3>
        <p>用 Ansible 统一批量管理与编排，沉淀可复用的运维 SOP。</p>
      </a>
      <a class="project-card" href="posts/sop-gitlab-cicd-guide.html">
        <h3>GitLab CI/CD 实践</h3>
        <p>从代码提交到自动部署的端到端流水线设计。</p>
      </a>
      <a class="project-card" href="posts/sop-prometheus-metrics-alerting-guide.html">
        <h3>Prometheus 监控告警</h3>
        <p>指标体系、采集与告警规则的最佳实践。</p>
      </a>
      <a class="project-card" href="posts/sop-grafana-dashboard-alerting-guide.html">
        <h3>Grafana 可视化与告警</h3>
        <p>面向 SRE 的看板设计与告警通道接入。</p>
      </a>
    </div>
  </section>

  <section class="resume-section" id="contact">
    <h2>联系方式</h2>
    <ul class="contact-list">
      <li>邮箱：<a href="mailto:demo@example.com">demo@example.com</a></li>
      <li>GitHub：<a href="https://github.com/example/demo" target="_blank" rel="noopener">github.com/example/demo</a></li>
      <li>微信：demo_wechat（MOCK）</li>
    </ul>
  </section>

</div>
