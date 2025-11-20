### **教程名称：《前端性能优化：从构建到 Nginx 部署全链路实战》**

**核心理念：** 以一个现代前端应用（Vite + React）的完整生命周期为主线，贯穿从代码构建、部署策略到 Nginx 服务端优化的每一个环节，构建端到端的性能优化视野与工程实践能力。

---

### **第一章：启航 —— 案例部署与性能基准**

- **1.1 项目介绍：从零到一的个人作品集**
  - **案例设定**：我们将贯穿整个教程，亲手优化一个基于 `Vite + React` 构建的现代化、包含多种静态资源（图片、字体、第三方库）的个人作品集网站。
- **1.2 首次部署与性能评估**
  - 部署一个“未经优化”的 Vite 应用作为性能基准 (Baseline)。
  - **专家工具箱**：熟练运用 Lighthouse、WebPageTest 及 Chrome DevTools (Network, Performance) 进行专业性能剖析，记录下详细的初始性能指标。
- **1.3 设定优化目标**
  - **量化目标**：根据首次评估结果，设定我们最终要达成的具体目标：Lighthouse 评分从 **`50-60`** 提升至 **`95+`**，核心 Web 指标（如 LCP）得到显著改善。

### **第二章：性能的基石 —— 现代前端构建优化**

- **2.1 构建产物优化：深入打包的艺术**
  - **代码分割 (Code Splitting)**：超越基础的路由懒加载，探讨基于组件、第三方库的手动分割策略。
  - **摇树优化 (Tree Shaking)**：不仅仅是配置，更要理解其原理与副作用 (side effects) 对其的影响。
  - **静态资源处理**：图片格式 (AVIF/WebP) 与压缩策略、SVG Sprite 技术、资源内联 (Inlining) 的利弊权衡。
  - **打包产物分析**：使用 `rollup-plugin-visualizer` 深入分析包体积构成，定位并优化 oversized 节点。

### **第三章：部署的艺术 —— Nginx 与容器化**

- **3.1 Nginx 核心概念与静态服务**
  - **Nginx 配置解剖学**：建立全局观——从 Global, Events, Http 到 Server, Location 的层级结构与 `include` 机制。
  - **静态资源基石**：
    - `mime.types` 的重要性：防止 JS 被当成文本解析。
    - **避坑指南**：彻底搞懂 `root` 与 `alias` 的区别，防止 404。
  - **核心指令解析**：`server` 块定义，`location` 匹配优先级（前缀 vs 正则）。
  - **SPA 路由终极方案**：深入理解 `try_files $uri $uri/ /index.html` 原理，解决 History Mode 刷新 404 问题。
- **3.2 优雅的部署：Dockerfile 与容器化**
  - **Dockerfile 最佳实践**：
    - **多阶段构建 (Multi-stage Build)**：分离构建与运行环境，将镜像体积压缩至 <30MB。
    - **构建优化**：利用 Docker Layer Cache 加速构建，使用 `.dockerignore` 减小上下文。
  - **“无停机”更新策略探讨**：
    - **标准方案**：Docker Compose 的滚动更新机制。
    - **单机“黑科技”**：在挂载卷模式下，利用软链接 (`ln -s`) 实现毫秒级原子化切换 (Blue-Green Deployment 变体)。
- **3.3 自动化部署：拥抱 CI/CD**
  - **核心理念**：告别手动 SCP，拥抱 GitOps。
  - **实战 GitHub Actions**：
    - **流水线设计**：Build -> Docker Push -> SSH Deploy。
    - **安全与版本管理**：使用 GitHub Secrets 管理凭证，使用 Commit SHA 作为镜像 Tag 实现可回溯。
- **3.4 进阶话题：运行时环境变量注入**
  - **痛点解析**：解决静态构建产物 (Build Once) 无法在不同环境（Staging/Prod）自动切换 API 地址的问题。
  - **解决方案**：利用 `docker-entrypoint` 与 `envsubst` 在 Nginx 启动前动态替换 HTML 中的占位符，实现“一次构建，处处运行”。

### **第四章：速度的翅膀 —— Nginx 缓存与压缩**

- **4.1 HTTP 缓存塔防体系**
  - **原理深潜**：彻底厘清强缓存与协商缓存，以及 `Cache-Control` (max-age, no-cache, no-store ...), `Expires`, `ETag`, `Last-Modified` 的协同工作机制。
  - **最佳实践**：为不同资源（HTML 入口、带 hash 的 CSS/JS、图片等）在 Nginx 中配置最佳的、分层级的缓存策略。
- **4.2 传输压缩的终极对决**
  - **Gzip vs. Brotli**：在 Nginx 中同时开启 `gzip` 和 `brotli` 压缩，理解 `brotli_static` 的作用，并对比两者的压缩率与 CPU 开销。
  - **性能度量**：通过压测工具（如 `wrk`）和 Network 面板，量化缓存与压缩带来的巨大性能提升。
- **4.3 云端加速：Nginx 与 CDN 的协同艺术**
  - **CDN 核心概念**：理解 CDN 如何通过边缘节点缓存内容，加速全球用户的访问。
  - **Nginx 回源配置**：配置 Nginx 作为源站，并设置正确的 `Cache-Control` 响应头，指导 CDN 节点的缓存行为（例如，`s-maxage` 指令）。
  - **缓存刷新策略**：探讨当静态资源更新后，如何通过 CDN 提供的 API 或手动方式刷新边缘节点的缓存。

### **第五章：网络的快车道 —— 协议与连接优化**

- **5.1 拥抱 HTTP/2 与 HTTP/3**
  - **从理论到实践**：在 Nginx 中开启 `HTTP/2`，并深入理解其多路复用、头部压缩等特性如何解决 HTTP/1.1 的队头阻塞问题。
  - **前沿探索**：简要介绍 `HTTP/3 (QUIC)`，并探讨其在弱网环境下的优势。
- **5.2 连接管理与复用**
  - 精解 Nginx 的 `keepalive_timeout` 与 `keepalive_requests`，探讨长连接在前端性能优化中的重要作用。

### **第六章：坚固的盾牌 —— 安全与反向代理**

- **6.1 部署即安全：HTTPS 与安全头**
  - **全站 HTTPS**：使用 `Let's Encrypt` 与 `Certbot` 为网站自动化配置和续签免费 SSL 证书。
  - **安全头盔**：在 Nginx 中配置 `HSTS`, `X-Frame-Options`, `X-Content-Type-Options` 等安全头，提升网站的安全性评级。
  - **内容安全策略 (CSP)**：学习配置 CSP，作为抵御 XSS 攻击的最后一道坚固防线。
- **6.2 Nginx 作为 API 网关**
  - **反向代理实战**：配置 `proxy_pass` 解决 API 跨域问题，并理解 `proxy_set_header` 的重要性。
  - **进阶路由与 A/B 测试**：使用 `map` 指令，根据请求特征（如请求头、Cookie）将流量动态路由到不同的后端服务。
- **6.3 基础防护与监控**
  - **请求限流**：配置 `limit_req_zone` 与 `limit_req`，防止应用被恶意流量拖垮。
  - **自定义日志与监控**：配置 JSON 格式的 `log_format`，并开启 `stub_status` 模块，为应用的可观测性打下基础。

---

### **附录一：核心工具与命令速查表**

- **A1.1 性能度量工具箱**
  - **Lighthouse**: 核心 Web 指标 (LCP, FID, CLS) 解读与优化建议。
  - **Chrome DevTools**: `Network` 面板瀑布图分析、`Performance` 面板火焰图初探。
  - **`wrk` / `ab`**: HTTP 压力测试命令常用参数与结果解读（QPS, Latency）。
- **A1.2 Nginx & Docker 常用命令**
  - **Nginx**: `nginx -t` (测试配置), `nginx -s reload` (平滑加载), `nginx -s stop` (停止服务)。
  - **Docker**: `docker ps`, `docker exec -it <container> bash`, `docker logs -f <container>`, `docker compose up -d --build`。
- **A1.3 Linux 生存必备命令**
  - **文件与目录**: `ls -la`, `cd`, `pwd`, `cp`, `mv`, `rm`, `find`, `grep`。
  - **系统与进程**: `top`/`htop`, `ps aux`, `kill`, `df -h`, `free -h`。
  - **网络工具**: `ping`, `curl`/`wget`, `ss`/`netstat`, `iptables -L`。
  - **权限管理**: `chmod`, `chown`, `sudo`。
- **A1.4 高效文本编辑：Vim 核心操作**
  - **模式切换**: 正常模式, 插入模式, 可视模式, 命令模式。
  - **光标移动**: `h/j/k/l`, `w/b`, `gg/G`, `^/$`。
  - **文本编辑**: `i/a/o`, `x`, `dd`, `yy`, `p`。
  - **命令模式**: `:%s/old/new/g`, `:w`, `:q`, `:wq`, `:q!`。
- **A1.5 Shell 脚本编程入门**
  - **变量**: 定义与使用 (`NAME="World"`, `echo "Hello, $NAME"`)。
  - **管道与重定向**: `|`, `>`, `>>`, `2>&1`。
  - **常用逻辑**: `if/then/else`, `for` 循环基础。
  - **实战脚本示例**: 一个简单的自动化部署或日志备份脚本。
- **A1.6 Nginx 常见错误急救手册 (Troubleshooting)**
  - **403 Forbidden**：权限不足或 `user` 指令配置错误的排查。
  - **404 Not Found**：`root` vs `alias` 路径混淆，`location` 优先级问题。
  - **502 Bad Gateway**：反向代理后端不可用时的排查思路。
  - **跨域问题 (CORS)**：区分 Nginx 层面与后端应用层面的 CORS 配置误区。

### **附录二：扩展阅读：从专家到大师**

- **E1. Nginx 模块化与动态扩展**
  - **简介**：了解 Nginx 的模块化架构，以及为什么需要动态/静态编译。
  - **实战**：演示如何手动编译 Nginx 并添加一个实用的第三方模块（例如 `ngx_brotli`）。
  - **前沿**：初探 `Nginx Unit`。
- **E2. 强大的 Nginx 脚本世界：初探 OpenResty**
  - **简介**：什么是 `OpenResty`？它如何通过 `Lua` 脚本赋予 Nginx 强大的动态能力。
  - **实战**：编写 Lua 脚本在 Nginx 内部实现定制化的访问控制逻辑。
- **E3. 高可用性（HA）与负载均衡进阶**
  - **简介**：什么是单点故障？
  - **Nginx 负载均衡策略**：介绍 `ip_hash`, `least_conn` 等不同策略。
  - **理论**：简述如何使用 `Keepalived` 配合虚拟 IP (VIP) 构建高可用 Nginx 集群。
- **E4. 复杂的 URL 重写：精通 Rewrite 规则**
  - **简介**：`rewrite` 指令与 `try_files` 的区别。
  - **实战**：通过案例学习 `rewrite` 的常用标志位（`last`, `break`, `redirect`, `permanent`）。
- **E5. 现代可观测性：Prometheus + Grafana**
  - **简介**：将 Nginx 监控从“日志文件”提升到“数据可视化”的维度。
  - **实战**：
    - 使用 `nginx-prometheus-exporter` 将 Nginx 的核心指标（连接数、请求数等）暴露给 Prometheus。
    - 编写 `prometheus.yml` 配置文件，抓取 Nginx 指标。
    - 在 `Grafana` 中导入社区提供的优秀 Nginx 监控仪表盘 (Dashboard)，实现对服务的炫酷可视化监控。

---
