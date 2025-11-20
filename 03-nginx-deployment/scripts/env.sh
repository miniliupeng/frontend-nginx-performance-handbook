#!/bin/sh

# 阻断错误：如果发生任何错误，立即退出
set -e

# 1. 定义我们要替换的变量列表
# 格式必须是 '$VAR_NAME $ANOTHER_VAR'
# ⚠️ 注意：必须保留单引号，否则 Shell 会在这里就展开变量
export EXISTING_VARS='$API_URL $DEBUG_MODE $SENTRY_DSN'

# 2. 定义目标文件
# 通常只需要替换 index.html
TARGET_FILE="/usr/share/nginx/html/index.html"

echo "🔍 [Entrypoint] Starting runtime env injection for $TARGET_FILE..."

# 3. 检查文件是否存在
if [ -f "$TARGET_FILE" ]; then
    # 4. 使用 envsubst 进行替换
    # 临时文件必须放在同一个挂载点/文件系统中，以确保 mv 操作是原子的
    envsubst "$EXISTING_VARS" < "$TARGET_FILE" > "$TARGET_FILE.tmp"
    
    mv "$TARGET_FILE.tmp" "$TARGET_FILE"
    
    echo "✅ [Entrypoint] Injected env vars: $EXISTING_VARS"
else
    echo "⚠️ [Entrypoint] Target file $TARGET_FILE not found, skipping injection."
fi

# 注意：这个脚本不需要 exit，Nginx 的入口点脚本会继续执行后续逻辑

