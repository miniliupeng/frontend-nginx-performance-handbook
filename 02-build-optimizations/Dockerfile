# 阶段一：构建 React 应用
# 我们使用一个基于 Alpine 的特定 Node.js 版本，以获得较小的基础镜像
FROM node:20-alpine AS builder

# 设置容器内的工作目录
WORKDIR /app

# 全局安装 pnpm
RUN npm install -g pnpm

# 复制依赖定义文件
# 这样做可以更好地利用 Docker 的层缓存机制
COPY ./app/package.json ./app/pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

# 复制应用源代码的其余部分
COPY ./app/ .

# 为生产环境构建应用
RUN pnpm run build

# 阶段二：使用 Nginx 提供应用服务
# 我们使用一个轻量的 Nginx 镜像
FROM nginx:1.25-alpine

# 移除默认的 Nginx 配置文件
RUN rm /etc/nginx/conf.d/default.conf

# 复制我们自定义的 Nginx 配置文件
COPY ./nginx/nginx.conf /etc/nginx/nginx.conf

# 从 'builder' 阶段复制构建好的静态文件
# 这就是多阶段构建的魅力！
COPY --from=builder /app/dist /usr/share/nginx/html

# 向外部暴露 80 端口
EXPOSE 80

# 当容器启动时，在前台启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
