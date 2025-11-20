# ==========================================
# Stage 1: Builder (构建阶段)
# ==========================================
FROM node:18-alpine AS builder

# 设置工作目录
WORKDIR /app

# 🚀 优化技巧 1：利用 Layer Cache
# 先只复制 package.json 和 lock 文件
COPY package.json package-lock.json ./

# 安装依赖
RUN npm ci

# 复制源代码
COPY . .

# 执行构建 (生成 dist 目录)
RUN npm run build


# ==========================================
# Stage 2: Runner (运行阶段)
# ==========================================
FROM nginx:alpine AS runner

# 🚀 优化技巧 2：设置时区
RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && \
    echo "Asia/Shanghai" > /etc/timezone

# 删除 Nginx 默认页面
RUN rm -rf /usr/share/nginx/html/*

# 从 Builder 阶段复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/nginx.conf
COPY conf.d/app.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

