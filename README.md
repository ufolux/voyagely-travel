# Voyagely 介绍页

远迹 Voyagely 的介绍网站，英文在根目录，中文在 `/zh/`。纯静态，构建不需要安装依赖。

## 改内容

- `src/text.en.json`、`src/text.zh.json`：全部文案、标题和搜索描述
- `src/config.json`：App Store、隐私政策、服务条款和支持页的网址。填了 `appStoreUrl`，按钮会从“试着排一天”换成下载；没填的页脚链接在正式版里不显示
- `src/style.css`、`src/build.mjs`、`src/day.js`：样式、页面结构、加地点演示

## 预览和测试

```bash
node src/build.mjs dist            # 预览版，带 noindex
node --test test/site.test.mjs
```

PR 上还会用 Chromium 和 WebKit 在四种宽度下打开两页，截图在 Actions 的附件里。

## 上线

合并到 `main` 会自动部署。第一次之前，在仓库的 Settings → Pages 里把 Source 选成 GitHub Actions。

网址是 `https://skyfly.xyz/<仓库名>/`，规范网址、中英文互指、分享图和 `sitemap.xml` 都跟着它生成。搜索引擎只看域名根目录的 `robots.txt`，所以上线后要到 Search Console 手动提交 `sitemap.xml`。

字体：Playfair Display、Plus Jakarta Sans，SIL Open Font License 1.1。
