# 3.2 优雅的部署：Dockerfile 与容器化

将前端应用“Docker 化”不仅仅是写一个 `Dockerfile` 那么简单。本节我们将打造一个生产级的镜像构建流程，它具备**极小的体积**（< 30MB）、**极快的构建速度**，并探讨如何实现“无停机”更新。

## 一、 Dockerfile 最佳实践：多阶段构建

很多初学者的 Dockerfile 是这样写的：
`FROM node` -> `COPY . .` -> `RUN npm install && npm run build` -> `EXPOSE 80` -> `CMD ["npm", "run", "preview"]`
**❌ 问题**：镜像体积高达 1GB+（包含完整的 Node 环境和 `node_modules`），且不能作为静态服务高效运行。

**✅ 解决方案：多阶段构建 (Multi-stage Build)**
我们将过程拆分为“构建环境”和“运行环境”：
1.  **Builder 阶段**：使用 Node 镜像，负责编译代码。
2.  **Runner 阶段**：使用 Nginx Alpine 镜像，只保留编译后的静态文件 (`dist`)。

### 📄 生产级 Dockerfile

```dockerfile
# ==========================================
# Stage 1: Builder (构建阶段)
# ==========================================
FROM node:18-alpine AS builder

# 设置工作目录
WORKDIR /app

# 🚀 优化技巧 1：利用 Layer Cache
# 先只复制 package.json 和 lock 文件
# 只有当依赖变化时，才重新运行 npm install
COPY package.json package-lock.json ./

# 安装依赖 (使用 ci 确保版本一致性)
RUN npm ci

# 复制源代码
COPY . .

# 执行构建 (生成 dist 目录)
RUN npm run build


# ==========================================
# Stage 2: Runner (运行阶段)
# ==========================================
FROM nginx:alpine AS runner

# 🚀 优化技巧 2：设置时区 (Alpine 默认是 UTC)
# 国内服务器通常需要 Asia/Shanghai，方便看日志
RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && \
    echo "Asia/Shanghai" > /etc/timezone

# 删除 Nginx 默认的静态页面
RUN rm -rf /usr/share/nginx/html/*

# 从 Builder 阶段复制构建产物到 Nginx 目录
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制自定义的 Nginx 配置 (上一节准备的)
COPY nginx.conf /etc/nginx/nginx.conf
COPY conf.d/app.conf /etc/nginx/conf.d/default.conf

# 暴露端口
EXPOSE 80

# 启动 Nginx (daemon off 让 Nginx 在前台运行，否则容器会退出)
CMD ["nginx", "-g", "daemon off;"]
```

---

## 二、 被忽视的神器：`.dockerignore`

如果不加这个文件，`COPY . .` 会把你的 `node_modules`（可能有几百 MB）、`.git` 目录甚至本地的日志文件全部发给 Docker 守护进程。
这不仅慢，还会导致构建缓存失效。

**📄 .dockerignore**
```text
# 依赖 (我们会在容器内重新安装)
node_modules
npm-debug.log

# Git
.git
.gitignore

# 本地构建产物
dist
build

# 编辑器配置
.vscode
.idea
*.md
```

---

## 三、 “无停机”更新策略 (Zero-Downtime Deployment)

前端虽然是静态资源，但直接覆盖文件可能导致用户请求到一半时资源 404。

### 方案 A：容器编排滚动更新 (推荐)
如果你使用 Docker Compose 或 K8s，这是最标准的方法。

**原理**：启动新容器 -> 等待健康检查通过 -> 切换流量 -> 停止旧容器。

```bash
# Docker Compose 更新命令
# 1. 拉取新镜像
docker compose pull

# 2. 启动新容器 (Docker 会自动处理滚动替换)
docker compose up -d --no-deps --build app
```

### 方案 B：单机“黑科技” —— 软链接原子切换
如果你不方便使用复杂的编排工具，或者是在物理机上部署，可以使用 Linux 的软链接 (`ln -s`) 实现原子级切换。

**原理**：
1.  `current` 软链接指向 `v1` 目录。
2.  部署 `v2` 目录。
3.  **原子操作**：修改 `current` 指向 `v2`。

**实战脚本 (`deploy.sh`)**：
```bash
#!/bin/bash

# 生成带时间戳的版本号
VERSION=$(date +%Y%m%d%H%M%S)
TARGET_DIR="/var/www/deployments/$VERSION"
LINK_PATH="/var/www/current"

echo "🚀 Deploying version $VERSION..."

# 1. 准备新版本的代码 (这里假设是解压 artifact)
mkdir -p $TARGET_DIR
cp -r ./dist/* $TARGET_DIR

# 2. 原子切换软链接
# ln -sfn: s=symbolic, f=force, n=no-dereference
# 这种方式切换是瞬间的，不会有 "文件复制中" 的中间状态
ln -sfn $TARGET_DIR $LINK_PATH

# 3. 可选：清理旧版本 (保留最近 5 个)
ls -dt /var/www/deployments/* | tail -n +6 | xargs rm -rf

echo "✅ Deployed successfully!"
```

**配置 Nginx 指向软链接**：
```nginx
server {
    # ...
    root /var/www/current; # 永远指向这个软链接
    # ...
}
```

