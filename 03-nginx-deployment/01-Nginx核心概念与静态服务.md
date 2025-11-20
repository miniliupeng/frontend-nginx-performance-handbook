# 3.1 Nginx 核心概念与静态服务

很多前端开发者对 Nginx 的认知停留在“复制粘贴 server 块”的阶段。本节我们将像解剖手术一样，拆解 Nginx 配置文件的骨架，理解其运作机制，并掌握部署 SPA（单页应用）的核心指令。

## 一、 Nginx 配置解剖学 (Configuration Anatomy)

Nginx 的配置文件通常位于 `/etc/nginx/nginx.conf`。它的结构是层级化的，理解这个层级有助于你建立全局观。

```nginx
# 1. Global (全局块)
# 控制 Nginx 运行的用户、进程数等底层参数
user  nginx;
worker_processes  auto;

# 2. Events (事件块)
# 决定 Nginx 如何处理连接（同步/异步，最大连接数）
events {
    worker_connections  1024;
}

# 3. Http (HTTP 核心块)
# 处理所有 HTTP 业务，包含 MIME 类型、日志格式、gzip 等通用配置
http {
    include       /etc/nginx/mime.types; # 关键：引入 MIME 类型映射
    default_type  application/octet-stream;

    # ... 日志、性能参数 ...

    # 4. Server (虚拟主机块)
    # 每个 Server 对应一个域名或端口
    # 通常通过 include conf.d/*.conf 引入，保持主配置整洁
    include /etc/nginx/conf.d/*.conf;
}
```

### 🔑 关键点：`include` 与模块化
生产环境中，我们**极少**直接修改 `nginx.conf`。通常的做法是：
1. 保持 `nginx.conf` 作为通用骨架。
2. 在 `http` 块末尾保留 `include /etc/nginx/conf.d/*.conf;`。
3. 为每个项目在 `conf.d/` 下创建一个独立的 `.conf` 文件（例如 `my-app.conf`）。

---

## 二、 静态服务的基石

### 1. `mime.types` 的重要性
你是否遇到过 JS 文件被浏览器当成纯文本直接显示，或者 `.woff2` 字体报 404 错误？
这通常是因为 Nginx 不知道这些后缀名对应的 **Content-Type**。
`include /etc/nginx/mime.types;` 这行指令将几百种文件后缀映射加载进来，是静态服务正常运行的基石。

### 2. `root` vs `alias`：404 制造机
这是新手最容易混淆的一对指令，配置错误会导致莫名其妙的 404。

*   **`root` (追加模式)**：
    用户的请求路径会**追加**到 root 指定的路径后面。
    ```nginx
    location /static/ {
        root /var/www/app;
    }
    # 请求：/static/img/logo.png
    # 寻找：/var/www/app/static/img/logo.png  <-- 注意：/static/ 被保留了
    ```

*   **`alias` (替换模式)**：
    用户的请求路径匹配部分会被 alias 指定的路径**替换**。
    ```nginx
    location /static/ {
        alias /var/www/app/assets/;
    }
    # 请求：/static/img/logo.png
    # 寻找：/var/www/app/assets/img/logo.png <-- 注意：/static/ 被替换成了 /assets/
    ```

> **🚑 避坑指南**：大部分情况下，直接在 `server` 块级使用 `root` 指定项目根目录是最简单、最不易出错的做法。仅在需要将特定 URL 映射到完全不同的物理目录时使用 `alias`。

---

## 三、 Location 匹配优先级

当一个请求到达，Nginx 会检查所有的 `location` 规则。谁说了算？记住这个口诀：
**精确 > 正则 > 前缀 (最长匹配)**

1.  `location = /` : **精确匹配**。只有完全等于 `/` 才匹配（通常用于加速首页）。
2.  `location ~ \.png$` : **正则匹配**。区分大小写。
3.  `location /api/` : **前缀匹配**。

**实战陷阱**：
如果你配置了 `location /` 和 `location /api/`，请求 `/api/users` 会匹配后者，因为它是更长的前缀。

---

## 四、 SPA 路由终极方案 (`try_files`)

React/Vue Router 使用 **History Mode** 时，URL 的改变是由前端 JS 控制的。
当用户在 `/about` 页面点击刷新，浏览器会向 Nginx 请求 `/about` 文件。但服务器上只有 `index.html`，并没有 `about` 这个文件，因此 Nginx 默认报 404。

**解决方案**：使用 `try_files` 将一切找不到的资源“兜底”回 `index.html`。

```nginx
server {
    listen 80;
    server_name example.com;
    root /usr/share/nginx/html; # 项目构建产物 (dist) 所在目录

    # 1. 优先处理静态资源
    # 匹配所有以 /assets/ 开头的请求（Vite 默认构建输出路径）
    location /assets/ {
        # 静态资源通常设置超长缓存
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # 2. 核心路由逻辑
    location / {
        # 按顺序尝试：
        # 1. $uri      : 尝试寻找请求对应的具体文件 (比如 favicon.ico)
        # 2. $uri/     : 尝试寻找请求对应的目录
        # 3. /index.html : 如果都找不到，返回 index.html (让前端路由接管)
        try_files $uri $uri/ /index.html;
    }
}
```

此配置实现了：
*   存在的图片、JS、CSS 文件 -> 直接返回 (命中 `$uri`)。
*   `/about`, `/dashboard` 等前端路由 -> 返回 `index.html` (命中 `/index.html`)。

