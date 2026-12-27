import { Transformer } from 'markmap-lib'
import DOMPurify from 'dompurify'
import sample from './sample.md?raw'
import { createView } from './view'
import { standalone, download } from './download'

const $ = selector => document.querySelector(selector)
const editor = $('textarea')
const message = $('#message')
const storageKey = 'zhijian.draft.v1'
const render = createView()
const transformer = new Transformer([])
transformer.md.set({ html: false })
transformer.md.renderer.rules.image = (tokens, i) => transformer.md.utils.escapeHtml(tokens[i].content)

// Keep text formatting, stripping links and resource-loading attributes.
function toTree(text) {
  const { root } = transformer.transform(text)
  function clean(node) {
    return {
      content: DOMPurify.sanitize(node.content, {
        ALLOWED_TAGS: ['b','strong','em','i','s','del','code','br','pre','mark','sub','sup'],
        ALLOWED_ATTR: [],
      }),
      children: node.children.map(clean),
    }
  }
  if (!root.content && !root.children.length) {
    root.content = transformer.md.utils.escapeHtml(text.trim())
  }
  return clean(root)
}

function count() {
  $('#count').textContent = editor.value.length + ' 字符'
}
function save() {
  try {
    localStorage.setItem(storageKey, editor.value)
    $('header small').textContent = '已保存到此浏览器'
  } catch {
    $('header small').textContent = '无法保存，请及时导出'
  }
}
async function update() {
  const empty = !editor.value.trim()
  $('#empty').hidden = !empty
  $('svg').style.display = empty ? 'none' : ''
  if (!empty) {
    try { await render(toTree(editor.value)) }
    catch { message.textContent = '导图生成失败，请检查 Markdown 内容。' }
  }
}

let composing = false
let timer
function schedule() {
  count()
  clearTimeout(timer)
  if (composing) return
  timer = setTimeout(() => {
    timer = null
    save()
    update()
  }, 200)
}
editor.addEventListener('compositionstart', () => { composing = true; clearTimeout(timer) })
editor.addEventListener('compositionend', () => { composing = false; schedule() })
editor.oninput = schedule
window.addEventListener('pagehide', () => { if (timer && !composing) save() })

const input = $('input')
$('#import').onclick = () => input.click()
input.onchange = async () => {
  const file = input.files[0]
  input.value = ''
  if (!file) return
  if (!/\.(md|markdown|txt)$/i.test(file.name)) {
    message.textContent = '请选择 .md、.markdown 或 .txt 文件。'
  } else if (file.size > 2 * 1024 * 1024) {
    message.textContent = '文件超过 2 MB，请精简后导入。'
  } else {
    try {
      editor.value = await file.text()
      editor.scrollTop = 0
      schedule()
      message.textContent = '文件已导入，已替换当前草稿。'
    } catch { message.textContent = '文件读取失败，请重试。' }
  }
}

const menu = $('details')
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) menu.open = false
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') menu.open = false
})
$('#markdown').onclick = () => {
  menu.open = false
  download(editor.value, 'md', 'text/markdown')
  message.textContent = '已请求下载 Markdown 文件。'
}
$('#html').onclick = () => {
  menu.open = false
  if (!editor.value.trim()) {
    message.textContent = '请输入 Markdown 后再导出。'
    return
  }
  download(standalone(toTree(editor.value)), 'html', 'text/html')
  message.textContent = '已请求下载。请打开 HTML 文件查看交互式导图。'
}

const tabs = document.querySelectorAll('nav button')
tabs.forEach((button, index) => {
  button.onclick = () => {
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)))
    $('.panes').classList.toggle('preview', index === 1)
  }
})

try { editor.value = localStorage.getItem(storageKey) ?? sample }
catch { editor.value = sample }
count()
update()
