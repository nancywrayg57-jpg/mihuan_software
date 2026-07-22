# 蜜獾官网部署手册

本手册只描述部署准备与操作模板，不表示生产环境已经部署或已经生效。实际服务器操作由管理员执行，并应在执行前确认影响范围、执行顺序与回滚方式。

## 1. DNS 解析

按管理员确认的部署计划配置：

- `www.honeybadgersoft.com`：A 记录指向 `43.111.225.107`
- 如启用裸域 `honeybadgersoft.com`：`@` A 记录指向 `43.111.225.107`

建议操作顺序：

1. 先配置 `www` 记录。
2. 等待 DNS 生效并确认服务器可响应 80 端口。
3. 获取并验证 HTTPS 证书。
4. 再启用 HTTP 到 HTTPS 的 301 跳转。
5. 如启用裸域，再启用裸域 DNS、证书覆盖和 301 跳转。

参考检查：

```bash
dig +short www.honeybadgersoft.com A
dig +short honeybadgersoft.com A
```

## 2. 服务器初始化

以下命令以 Ubuntu / Debian 系统为例，其他发行版按实际包管理器调整：

```bash
sudo apt-get update
sudo apt-get install -y nginx certbot python3-certbot-nginx
sudo mkdir -p /var/www/mihuan-site/releases
sudo mkdir -p /var/www/mihuan-site/shared
sudo chown -R <DEPLOY_USER>:<DEPLOY_GROUP> /var/www/mihuan-site
```

目录规划：

- `/var/www/mihuan-site/releases/<release-id>`：每次发布的完整 Astro `dist` 产物。
- `/var/www/mihuan-site/current`：指向当前版本的软链，Nginx `root` 使用该路径。
- `/var/www/mihuan-site/shared`：预留共享文件目录，当前静态官网无需写入运行态数据。
- `/etc/nginx/sites-available/mihuan-site.conf`：Nginx 站点配置。
- `/etc/nginx/sites-enabled/mihuan-site.conf`：指向 enabled 配置的软链。

安装配置模板：

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/mihuan-site.conf
sudo ln -sfn /etc/nginx/sites-available/mihuan-site.conf /etc/nginx/sites-enabled/mihuan-site.conf
sudo nginx -t
sudo systemctl reload nginx
```

## 3. HTTPS 证书与自动续签

证书至少覆盖 `www.honeybadgersoft.com`。如果启用裸域，证书也必须覆盖 `honeybadgersoft.com`。

推荐使用 Nginx 插件模式：

```bash
sudo certbot --nginx -d www.honeybadgersoft.com
```

启用裸域时：

```bash
sudo certbot --nginx -d www.honeybadgersoft.com -d honeybadgersoft.com
```

如需 webroot 模式，可先确保 80 端口可访问，再执行：

```bash
sudo certbot certonly --webroot -w /var/www/mihuan-site/current -d www.honeybadgersoft.com
```

启用裸域时：

```bash
sudo certbot certonly --webroot -w /var/www/mihuan-site/current -d www.honeybadgersoft.com -d honeybadgersoft.com
```

自动续签检查：

```bash
systemctl list-timers | grep certbot
sudo certbot renew --dry-run
```

如果目标系统未启用 systemd timer，可配置 cron。示例：

```cron
17 3 * * * certbot renew --quiet --deploy-hook "systemctl reload nginx"
```

## 4. 构建与发布流程

本地或 CI 构建：

```bash
cd site
npm ci
npm run build
cd ..
```

发布到服务器的命令模板：

```bash
export RELEASE_ID=$(date +%Y%m%d%H%M%S)
rsync -az --delete -e "ssh -i <SSH_KEY_PATH>" site/dist/ <DEPLOY_USER>@43.111.225.107:/var/www/mihuan-site/releases/$RELEASE_ID/
ssh -i <SSH_KEY_PATH> <DEPLOY_USER>@43.111.225.107 "ln -sfn /var/www/mihuan-site/releases/$RELEASE_ID /var/www/mihuan-site/current && sudo nginx -t && sudo systemctl reload nginx"
```

占位说明：

- `<DEPLOY_USER>`：管理员确认的发布用户。
- `<DEPLOY_GROUP>`：管理员确认的发布目录用户组。
- `<SSH_KEY_PATH>`：本机部署用密钥文件路径，不得写入仓库。

如改用 `scp`：

```bash
export RELEASE_ID=$(date +%Y%m%d%H%M%S)
ssh -i <SSH_KEY_PATH> <DEPLOY_USER>@43.111.225.107 "mkdir -p /var/www/mihuan-site/releases/$RELEASE_ID"
scp -i <SSH_KEY_PATH> -r site/dist/* <DEPLOY_USER>@43.111.225.107:/var/www/mihuan-site/releases/$RELEASE_ID/
ssh -i <SSH_KEY_PATH> <DEPLOY_USER>@43.111.225.107 "ln -sfn /var/www/mihuan-site/releases/$RELEASE_ID /var/www/mihuan-site/current && sudo nginx -t && sudo systemctl reload nginx"
```

## 5. 回滚方式

保留最近至少 2 个发布目录。发生异常时将 `current` 软链切回上一版：

```bash
ls -1 /var/www/mihuan-site/releases
sudo ln -sfn /var/www/mihuan-site/releases/<PREVIOUS_RELEASE_ID> /var/www/mihuan-site/current
sudo nginx -t
sudo systemctl reload nginx
```

回滚后重新检查首页、三语入口、`/sitemap.xml`、`/robots.txt`、`/favicon.png` 和随机不存在路径的 404 页面。

## 6. 风险声明

- 影响范围：Nginx 站点配置、HTTP/HTTPS 跳转、静态资源缓存和官网域名访问。
- 生效顺序：先确认 DNS 和证书，再启用 HTTPS 跳转；裸域仅在 DNS 与证书都确认后启用。
- DNS 风险：解析生效存在等待时间，切换期间不同地区可能命中不同记录。
- 证书风险：证书未覆盖裸域时不得启用裸域 443 跳转块。
- 缓存风险：`/_astro/` 指纹资源使用长缓存；非指纹 HTML 使用短缓存，发布后以新构建产物和软链切换控制版本。
- 回滚要求：每次发布前记录当前 `current` 指向的 release id，发布后保留上一版产物目录。
