# ruHenry 的推荐站

影视与阅读导航，可直接部署在 GitHub Pages。页面无构建步骤，不依赖外部字体、接口或前端框架。用户点击链接后才会进入外站。

## 本地查看

在仓库根目录执行 `python3 -m http.server 3000 --bind 127.0.0.1`，打开 <http://127.0.0.1:3000/>。在搜索框外按 `/` 聚焦搜索，按 `Esc` 清空。搜索支持用空格组合关键词。

- `#movie`、`#novel`、`#star` 分别打开影视、阅读和当前浏览器的收藏。
- 收藏、视图和主题保存在当前来源的 `localStorage`，沿用 `rh.favorites`、`rh.view` 和 `rh.theme`。同源标签页之间会同步。清除站点数据会移除这些偏好。
- 没有脚本时仍可打开主链接、备用入口及 GitHub Issues。提交推荐和反馈前请留意 Issue 的公开范围。

## 维护

1. 在 `index.html` 的 `#sites` 中编辑对应的 `article`。更新地址时一并修改主链接、显示域名、搜索别名及页脚日期。保留原有的 `id`，否则用户已保存的收藏会失效。
2. 新增站点可复制同类别的卡片，使用唯一的 `id`，在 `data-tags` 添加拼音或别名。新窗口链接保留 `rel="noopener noreferrer"`。
3. 样式与断点见 `style.css`，插画见 `reading.svg`，交互逻辑见 `app.js`。首屏主题在 HTML 头部读取，避免加载时闪白。
4. 测试位于 `tests/site.py`。安装 `python3 -m pip install playwright` 及 `python3 -m playwright install chromium` 后，运行 `python3 tests/site.py`。脚本启动临时本机服务，覆盖页面布局和交互，不访问外部站点。新增站点或换址后请同步更新数量或地址断言。

## 无名小站换址记录

2026-12-20，原站 `www.gying.si` 的「获取新网址」按钮从 `/urlop/` 返回了 7 个候选域名。页面采用列表的前两个，主入口为 `www.星际穿越.com`，备用入口为 `www.教父.com`。当次请求均抵达浏览器安全验证页，未验证后续内容。

若再次换址，请先核对原站公告、域名和落地页。页面使用手动确认的静态链接，不会自动接受第三方接口返回的跳转地址。
