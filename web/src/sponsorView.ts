// Only a visible, loaded creative can emit the optional measurement hook.
// Events are deduplicated in memory; no network request, storage or account identifier.
const reported = new Set<string>()
export function observeSponsorView(target: HTMLElement, placement: string, creativeId: string) {
  const key = location.pathname + '|' + placement + '|' + creativeId
  if (reported.has(key) || typeof IntersectionObserver === 'undefined') return () => {}
  let inView = false, timer: number | undefined
  const cancel = () => { if (timer !== undefined) window.clearTimeout(timer); timer = undefined }
  function consider() {
    cancel()
    if (!inView || document.visibilityState !== 'visible' || reported.has(key) || !target.isConnected) return
    timer = window.setTimeout(() => {
      timer = undefined
      const image = target.querySelector('img')
      if (inView && document.visibilityState === 'visible' && image?.complete && image.naturalWidth > 0 && target.isConnected && target.getClientRects().length && !reported.has(key)) {
        reported.add(key)
        window.dispatchEvent(new CustomEvent('batchboss:sponsor-view', {detail: {placement, creativeId}}))
        cleanup()
      }
    }, 1000)
  }
  const observer = new IntersectionObserver(([entry]) => {
    const next = Boolean(entry?.isIntersecting && entry.intersectionRatio >= .5)
    if (next !== inView) { inView = next; consider() }
  }, {threshold: [.5]})
  function cleanup() {
    cancel()
    observer.disconnect()
    document.removeEventListener('visibilitychange', consider)
  }
  observer.observe(target)
  document.addEventListener('visibilitychange', consider)
  return cleanup
}
