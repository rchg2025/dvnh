#!/usr/bin/env bash
# ==============================================================================
# Script Tự Động Cài Đặt & Triển Khai DVNH lên VPS (Ubuntu / Debian / CentOS)
# Domain: dvnh.nsgpc.edu.vn
# ==============================================================================

set -e

DOMAIN="dvnh.nsgpc.edu.vn"
APP_DIR="/var/www/dvnh"
REPO_URL="https://github.com/rchg2025/dvnh.git"

echo "============================================================"
echo "🚀 BẮT ĐẦU CÀI ĐẶT & DEPLOY WEB APP DỊCH VỤ NGƯỜI HỌC"
echo "🌐 Domain: $DOMAIN"
echo "============================================================"

# 1. Cập nhật hệ thống & cài đặt Git, Curl, Nginx
echo "📦 1/6: Cập nhật hệ thống và cài đặt công cụ cần thiết..."
if [ -f /etc/debian_version ]; then
    apt-get update -y
    apt-get install -y curl git nginx ufw build-essential
elif [ -f /etc/redhat-release ]; then
    yum update -y
    yum install -y curl git nginx gcc-c++ make
fi

# 2. Cài đặt Node.js 20 LTS & PM2
echo "📦 2/6: Cài đặt Node.js 20 LTS và PM2..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs || yum install -y nodejs
fi

npm install -g pm2

echo "✓ Node.js version: $(node -v)"
echo "✓ NPM version: $(npm -v)"

# 3. Kéo mã nguồn từ GitHub
echo "📥 3/6: Tải mã nguồn từ GitHub ($REPO_URL)..."
mkdir -p /var/www
if [ -d "$APP_DIR/.git" ]; then
    cd "$APP_DIR"
    git fetch origin
    git reset --hard origin/main
else
    rm -rf "$APP_DIR"
    git clone "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
fi

# 4. Cấu hình biến môi trường và Build ứng dụng
echo "⚙️ 4/6: Cài đặt thư viện và build ứng dụng..."
cd "$APP_DIR"

if [ ! -f .env ]; then
    cat <<EOT > .env
DATABASE_URL="file:./dev.db"
ADMIN_PASSWORD="admin123@dvnh"
ADMIN_SESSION_SECRET="dvnh-secure-secret-token-key-2026"
NEXT_PUBLIC_APP_NAME="Cổng Dịch Vụ Người Học"
NEXT_PUBLIC_SCHOOL_NAME="HỆ THỐNG ĐÀO TẠO CÔNG NGHỆ & DU LỊCH"
NEXT_PUBLIC_HOTLINE="028.3868.xxxx"
NEXT_PUBLIC_EMAIL="dichvunguoidung@truong.edu.vn"
EOT
fi

npm install
npx prisma generate
npx prisma db push
npm run seed
npm run build

# 5. Khởi chạy ứng dụng với PM2
echo "⚡ 5/6: Khởi chạy ứng dụng bằng PM2..."
pm2 stop dvnh || true
pm2 delete dvnh || true
pm2 start npm --name "dvnh" -- start -- -p 3000
pm2 save
pm2 startup | tail -n 1 | bash || true

# 6. Cấu hình Nginx Reverse Proxy
echo "🌐 6/6: Cấu hình Nginx Reverse Proxy cho $DOMAIN..."
NGINX_CONF="/etc/nginx/sites-available/$DOMAIN"
if [ -d /etc/nginx/sites-available ]; then
    cat <<EOT > "$NGINX_CONF"
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOT
    ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/$DOMAIN"
    rm -f /etc/nginx/sites-enabled/default || true
else
    # CentOS / RHEL
    cat <<EOT > "/etc/nginx/conf.d/$DOMAIN.conf"
server {
    listen 80;
    server_name $DOMAIN;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOT
fi

nginx -t
systemctl restart nginx || service nginx restart

echo "============================================================"
echo "🎉 HOÀN TẤT TRIỂN KHAI THÀNH CÔNG!"
echo "🌐 Tên miền truy cập: http://$DOMAIN"
echo "🔐 Cổng Quản trị: http://$DOMAIN/admin"
echo "🔑 Tài khoản Admin: admin / admin123@dvnh"
echo "============================================================"
