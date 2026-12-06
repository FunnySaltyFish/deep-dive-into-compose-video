# 留言服务（`?review`）

幻灯片地址加上 `?review` 后，右侧出现留言按钮，评审者可以对每一页留言。留言存在这个小服务里（Node 18+，零依赖，一个 JSON 文件）。

## 本地预览

```bash
cd talk/slides
npm run review      # 同时托管仓库根目录 + 留言接口
# 打开 http://localhost:4174/talk/slides/?review
```

## 部署到服务器

**当前线上**（`cn` 主机，www.funnysaltyfish.fun）：服务 `kotlin2026-review.service`（`127.0.0.1:4174`），程序和数据在 `~/kotlin2026-review/`（`comments.json`），nginx 路由写在 `/etc/nginx/conf.d/www.conf` 的 `location ^~ /kotlin2026/api/`。更新服务端：`scp review.mjs cn:kotlin2026-review/ && ssh cn sudo systemctl restart kotlin2026-review`。

以下是从零部署的步骤：

部署工作流用 `rsync --delete` 同步 `~/html/kotlin2026/`，所以**留言数据不能放在那个目录里**。

1. 把 `review.mjs` 放到服务器上，例如 `~/kotlin2026-review/review.mjs`。
2. systemd（`/etc/systemd/system/kotlin2026-review.service`）：

   ```ini
   [Unit]
   Description=Kotlin 2026 slides review comments
   After=network.target

   [Service]
   User=<部署用户>
   Environment=PORT=4174
   Environment=REVIEW_DATA=/home/<部署用户>/kotlin2026-review/comments.json
   Environment=REVIEW_ADMIN_TOKEN=<随便一串长随机字符>
   ExecStart=/usr/bin/node /home/<部署用户>/kotlin2026-review/review.mjs
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

   `sudo systemctl enable --now kotlin2026-review`

3. nginx，在托管 `/kotlin2026/` 的 server 块里加：

   ```nginx
   location /kotlin2026/api/ {
       proxy_pass http://127.0.0.1:4174;
       proxy_set_header X-Real-IP $remote_addr;
       client_max_body_size 32k;
   }
   ```

然后把 `https://<域名>/kotlin2026/?review` 发给评审者。

## 管理

- 在自己的浏览器里打开一次 `…/?review&admin=<REVIEW_ADMIN_TOKEN>`，这个浏览器就能把留言“标为已处理”、删除任何留言（token 存进 localStorage，并从地址栏去掉）。
- 评审者只能删除自己的留言（凭浏览器里的随机 id）。
- 每个 IP 10 分钟最多 20 条；单条最多 2000 字。
- 留言按页面的第一个 cue id 存储，`plan.js` 调整页序后仍然落在原来那一页。
- 数据就是一个 JSON 文件，直接 `cat` 就能看全部留言。
