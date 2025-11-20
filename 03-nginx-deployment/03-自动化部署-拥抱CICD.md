# 3.3 自动化部署：拥抱 CI/CD

手动 SSH 到服务器 -> `git pull` -> `npm run build` -> `cp ...` 是最原始的部署方式，既容易出错又难以回滚。
本节我们将使用 **GitHub Actions** 搭建一条现代化的 CI/CD 流水线，实现“代码一推，自动上线”。

## 一、 核心理念：GitOps

我们的目标流程：
1.  **Dev**: 开发人员将代码 push 到 `main` 分支。
2.  **CI (持续集成)**: GitHub Actions 自动触发，进行构建并打包 Docker 镜像，推送到 Docker Hub。
3.  **CD (持续部署)**: GitHub Actions 通过 SSH 连接服务器，拉取新镜像并重启容器。

## 二、 准备工作

### 1. 注册 Docker Hub
你需要一个 Docker Hub 账号来存储私有镜像。假设你的用户名是 `myuser`，仓库名是 `my-app`。

### 2. 配置 GitHub Secrets
为了安全，我们不能把密码直接写在代码里。
进入 GitHub 仓库 -> `Settings` -> `Secrets and variables` -> `Actions` -> `New repository secret`，添加以下变量：

| Secret Name | 说明 |
| :--- | :--- |
| `DOCKERHUB_USERNAME` | Docker Hub 用户名 |
| `DOCKERHUB_TOKEN` | Docker Hub Access Token (推荐) 或密码 |
| `SSH_HOST` | 你的服务器 IP 地址 |
| `SSH_USERNAME` | 服务器登录用户名 (如 root) |
| `SSH_KEY` | 服务器的私钥内容 (`cat ~/.ssh/id_rsa`) |

## 三、 实战：编写 Workflow

在项目根目录创建 `.github/workflows/deploy.yml`（教程演示存放在 `03-nginx-deployment/workflows/deploy.yml`）。

### 关键技术点解析

1.  **Commit SHA Tagging**:
    `tags: ${{ secrets.DOCKERHUB_USERNAME }}/my-app:${{ github.sha }}`
    我们不仅推送 `latest` 标签，还推送带 `commit hash` 的标签。这样如果上线后发现 Bug，可以立刻回滚到上一个 hash 对应的镜像，**这是生产环境的救命稻草**。

2.  **ssh-action**:
    使用 `appleboy/ssh-action` 插件，它就像一个临时的 SSH 客户端，帮我们在远程服务器上执行命令。

3.  **清理旧镜像**:
    `docker image prune -f` 用于删除没有标签的悬空镜像 (dangling images)，防止磁盘被撑爆。

---

## 四、 常见问题排查

### Q: SSH 连接失败？
*   检查 GitHub Secrets 中的私钥是否包含 `-----BEGIN OPENSSH PRIVATE KEY-----` 头尾。
*   检查服务器防火墙是否放行了 SSH 端口。

### Q: 构建速度太慢？
*   确保在 `.github/workflows` 配置文件中开启了 Docker 构建缓存 (Buildx cache)。
*   检查 `.dockerignore` 是否生效，不要把 `node_modules` 上传上去。

