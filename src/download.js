import viewer from 'virtual:viewer'

export function standalone(root) {
  const data = JSON.stringify(root).replaceAll('<', '\\u003c')
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>枝间 · 思维导图</title>
<style>
body{margin:0;height:100dvh;display:flex;flex-direction:column;font-family:system-ui;color:#181817}
header,nav{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
header{padding:14px 18px;justify-content:space-between;border-bottom:1px solid #e6e5e0}
button{font:14px system-ui;background:white;border:1px solid #ddd;border-radius:12px;padding:8px 12px;cursor:pointer}
button:hover{background:#f5f5f3}
p{margin:0 18px;font-size:12px}
svg{width:100%;flex:1;min-height:0}
</style></head><body>
<header><strong>枝间 · 思维导图</strong><nav>
<button id="plus">放大</button><button id="minus">缩小</button><button id="fit">适应画布</button>
<button id="expand">全部展开</button><button id="collapse">全部折叠</button>
</nav></header>
<p>拖动画布 · 滚轮缩放 · 点击节点圆点展开或折叠</p>
<svg></svg>
<script id="data" type="application/json">${data}</script>
<script>${viewer}</script></body></html>`
}

export function download(content, ext, mime) {
  const a = document.createElement('a')
  a.download = 'zhijian-mindmap.' + ext
  a.href = URL.createObjectURL(new Blob([content], { type: mime + ';charset=utf-8' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
