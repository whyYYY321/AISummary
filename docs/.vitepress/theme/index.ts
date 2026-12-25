import DefaultTheme from 'vitepress/theme'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp() {
    if (typeof window === 'undefined') return

    // Add full-title tooltips to the (truncated) outline links on the left.
    let scheduled = false
    const applyTitles = () => {
      scheduled = false
      document.querySelectorAll<HTMLAnchorElement>('.VPDocAsideOutline .outline-link').forEach((link) => {
        const text = link.textContent?.trim() ?? ''
        if (text && link.getAttribute('title') !== text) {
          link.setAttribute('title', text)
        }
      })
    }
    const schedule = () => {
      if (scheduled) return
      scheduled = true
      window.requestAnimationFrame(applyTitles)
    }

    const start = () => {
      applyTitles()
      const root = document.getElementById('VPContent') ?? document.body
      new MutationObserver(schedule).observe(root, {
        childList: true,
        subtree: true,
        characterData: true
      })
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start, { once: true })
    } else {
      start()
    }
  }
}
