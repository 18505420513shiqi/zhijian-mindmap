# 枝间

单页 Markdown 思维导图，使用 Vite、Markmap 和 DOMPurify。所有转换都在浏览器完成。草稿保存在当前网站的 localStorage，清除网站数据会丢失草稿。新导入的文件会覆盖当前草稿。

## 开发与验证

使用 Node.js 22.12+ 和 npm。

```sh
npm ci
npm run dev
```

生产构建与预览使用以下命令。

```sh
npm run build
npm run preview -- --port 4376
```

在另一个终端执行 `npm test`，需要已安装 Google Chrome。也可运行 `npm test -- https://zhijian-mindmap-beta.vercel.app` 检查正式站。测试使用独立浏览器上下文，覆盖组合输入、草稿恢复、文件校验、导图操作、移动切换、网络请求及断网打开 HTML。

## 实现说明

- `src/main.js` 负责输入、草稿与 Markdown 解析。禁用原始 HTML 和插件，图片保留替代文本，链接保留文字。
- `src/view.js` 负责网页与离线文件共用的 Markmap 操作。
- `vite.config.js` 使用 esbuild 将离线查看器打包为本地字符串，`src/download.js` 将它与清理后的树数据一起写入独立 HTML。
- `dist/` 可部署到静态托管环境。生产站仅需同源页面、脚本和样式，无需环境变量。
