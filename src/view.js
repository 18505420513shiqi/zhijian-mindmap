import { Markmap } from 'markmap-view'

export function createView() {
  const svg = document.querySelector('svg')
  const map = new Markmap(svg, {
    color: () => '#333333',
    paddingX: 12, spacingHorizontal: 64, spacingVertical: 12,
    maxWidth: 320, scrollForPan: false, duration: 180,
  })
  const fit = () => {
    if (map.state.data && svg.clientWidth) return map.fit()
  }
  async function foldAll(fold) {
    if (!map.state.data) return
    function visit(node) {
      node.payload = { ...node.payload, fold }
      node.children?.forEach(visit)
    }
    visit(map.state.data)
    await map.renderData()
    fit()
  }
  document.querySelector('#plus').onclick = () => map.rescale(1.25)
  document.querySelector('#minus').onclick = () => map.rescale(0.8)
  document.querySelector('#fit').onclick = fit
  document.querySelector('#collapse').onclick = () => foldAll(1)
  document.querySelector('#expand').onclick = () => foldAll(0)

  let pending
  async function render(root) {
    pending = root
    if (!svg.clientWidth) return
    pending = null
    await map.setData(structuredClone(root))
    fit()
  }
  new ResizeObserver(() => pending ? render(pending) : fit()).observe(svg)
  return render
}
