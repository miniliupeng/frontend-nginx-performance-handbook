# 第一章教程：启航 —— 案例部署与性能基准

欢迎来到《前端性能优化：从构建到 Nginx 部署全链路实战》的第一站！

在本章中，我们将从零开始，亲手搭建并部署一个功能完整、技术栈现代，但**未经任何优化**的个人作品集网站。它将作为我们整个优化之旅的起点和**“性能基准线 (Baseline)”**。

---

## 1.1 项目介绍：从零到一的个人作品集

#### **案例设定**

> 在性能优化的世界里，最好的学习材料，就是一个“千疮百孔”的真实案例。

我们的起点，是一个基于 **`Vite` + `React` + `TypeScript`** 技术栈构建的现代化个人作品集网站。它并非一个简单的“Hello World”，而是包含了丰富的组件和我们特意埋下的一些“性能地雷”，以模拟真实世界的复杂性。

我们这么做的目的，是为了在后续章节中，每一次优化都能像外科手术一样，精准地切除一个“病灶”，并用 Lighthouse 的数据清晰地看到“疗效”。

这些“性能地雷”包括：

*   **巨型图片**: 在 `app/src/components/Hero.tsx` 中，我们引用了一张 **2.6MB** 的 `hero-image-large.jpg`。这是导致首屏加载缓慢、LCP（最大内容绘制）指标糟糕的典型元凶。
*   **大型第三方库**:
    *   在 `app/src/components/Projects.tsx` 中，我们**完整导入了 `lodash`**，即使只用到了其中一个函数。这完美地模拟了 Tree Shaking 失效的场景。
    *   我们还引入了功能强大的**图表库 `ECharts`** (`app/src/components/Chart.tsx`)，它同样是一个体积不小的依赖，是代码分割（Code Splitting）的绝佳优化对象。
*   **自定义字体**: 在 `app/src/index.css` 中，我们通过 `@font-face` 引入了 `Roboto` 字体。网络字体的加载策略，是影响 FOUT (无样式文本闪烁) 和 FOIT (不可见文本闪烁) 的关键。

*   **[➡️ 查看应用源代码](./app/)**

---

## 1.2 首次部署与性能评估

#### **部署方案：Docker + Nginx 精讲**

为了模拟真实的生产环境，我们使用 **Docker**（环境标准化）和 **Nginx**（高性能 Web 服务器）这对黄金组合来部署应用。

> **Nginx 配置 (`./nginx/nginx.conf`) 详解**

*   `worker_connections 1024;`: 设置每个 Nginx 工作进程能处理的最大并发连接数。
*   `sendfile on;`: 开启高效的文件传输模式，减少内核态到用户态的数据拷贝，提升静态文件服务性能。
*   `keepalive_timeout 65;`: 开启长连接，允许单个 TCP 连接处理多个 HTTP 请求，减少了频繁建立连接的开销。
*   `root /usr/share/nginx/html;`: 指定网站文件的根目录，这个路径是在 Docker 容器内部的。
*   `try_files $uri $uri/ /index.html;`: **单页应用部署的灵魂**。它指示 Nginx，当收到一个浏览器请求（例如 `/projects`）时，按顺序尝试查找：① 是否有完全匹配的文件 (`$uri`) -> ② 是否有匹配的目录 (`$uri/`) -> ③ 如果都没有，则返回 `/index.html`。这巧妙地将路由控制权交还给了 React Router。
*   **[➡️ 查看 Nginx 配置文件](./nginx/nginx.conf)**

> **Docker 配置 (`./Dockerfile`, etc.) 深度剖析**

*   **`.dockerignore`**: 它的作用和 `.gitignore` 完全一样，在执行 `COPY` 命令前，告诉 Docker 忽略掉 `node_modules` 等文件。这极大地**加快了构建速度**（避免传输 GigaBytes 的文件）并**保证了构建的纯净性**（避免本地依赖与容器内的 Linux 环境冲突）。
*   **`Dockerfile` 多阶段构建**:
    1.  **构建阶段 (`FROM node:20-alpine AS builder`)**: 我们在一个包含完整 Node.js 环境的 "builder" 容器中，执行 `pnpm install` 和 `pnpm run build`。这个阶段会产生庞大的 `node_modules` 和中间文件，但没关系，它们只是临时的。
    2.  **运行阶段 (`FROM nginx:1.25-alpine`)**: 我们换用一个极度轻量的 Nginx 官方镜像作为最终的“运行环境”。
    3.  **`COPY --from=builder /app/dist ...`**: 这是多阶段构建的魔法！我们**只从** "builder" 阶段拷贝出最终的构建产物 `dist` 目录。这意味着所有开发依赖、`node_modules`、源代码等都被**彻底抛弃**。
    4.  **结果**: 我们的最终镜像体积只有几十 MB，而不是几 GB，同时因为不含开发工具而更加安全。
*   **[➡️ 查看 Dockerfile](./Dockerfile)**

#### **动手环节：构建与运行**

1.  **前提条件**: 确保你的电脑已经安装了 Docker Desktop 并且它正处于运行状态。
2.  **执行命令**: 在当前的 `01-baseline` 目录下，打开终端，运行以下命令：
    ```bash
    docker compose up --build
    ```
3.  **访问应用**: 构建成功后，在你的浏览器中打开 `http://localhost:8080`。

#### **专家工具箱：Lighthouse 性能评估**

应用成功运行后，我们使用 Chrome DevTools 内置的 Lighthouse 工具，为它进行一次全面的性能“体检”。

**测试配置**:
*   **Mode**: `Navigation`
*   **Device**: `Mobile` (移动端优先是性能优化的黄金法则)
*   **Categories**: `Performance`

**评估结果解读**:

我们得到了以下这份“惨不忍睹”的性能报告，这正是我们需要的“基准线”。让我们来深入解读几个核心的“重灾区”指标：

*   **LCP (Largest Contentful Paint): 22.9 秒**
    *   **问题诊断**: LCP 衡量的是视口中最大可见图片或文本块的渲染时间。**22.9 秒**是一个灾难性的数字（理想值应 < 2.5s）。罪魁祸首毫无疑问是那张 **2.6MB 的巨型背景图**。在模拟的慢速 4G 网络下，浏览器需要花费极长的时间去下载这张图片，导致用户长时间面对一个没有主视觉的页面。
*   **FCP (First Contentful Paint): 7.9 秒**
    *   **问题诊断**: FCP 衡量的是页面上第一个 DOM 元素（无论是文本、图片还是 canvas）的渲染时间。**7.9 秒**同样非常糟糕（理想值应 < 1.8s）。这背后的原因更复杂，通常是**渲染阻塞资源 (Render-Blocking Resources)** 导致的。我们的 CSS 文件和体积巨大的 JavaScript 包（因为全量引入了 `lodash` 和 `ECharts`）必须被完全下载和解析后，浏览器才能开始绘制页面，从而极大地推迟了首次渲染。
*   **性能总分 (Performance Score): 54 / 100**
    *   这个分数是根据 LCP, FCP, TBT (总阻塞时间) 等多个指标加权计算得出的。它直观地告诉我们，这个应用的移动端用户体验处于“**亟待改进**”的状态。

| Metric                  | Result      | Status      |
| ----------------------- | ----------- | ----------- |
| **Performance Score**   | **54 / 100**| 🟠 Needs Improvement |
| First Contentful Paint  | 7.9 s       | 🔴 Poor     |
| Largest Contentful Paint| 22.9 s      | 🔴 Poor     |
| Total Blocking Time     | 210 ms      | 🟢 Good     |
| Cumulative Layout Shift | 0           | 🟢 Good     |

![Lighthouse Baseline Report](./docs/lighthouse-baseline-report.jpg)

---

## 1.3 设定优化目标

#### **量化目标**

根据这份基准报告，我们为接下来的优化之旅设定了清晰、可量化的总目标：

> **将 Lighthouse 性能总分从 `54` 分提升至 `95+` 分，并将 LCP 等核心 Web 指标优化到“良好”的绿色区间。**

现在，我们对敌人的阵地已经侦察完毕。在下一章中，我们将正式发起进攻！
