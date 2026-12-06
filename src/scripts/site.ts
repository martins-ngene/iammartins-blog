/*
  All client behaviour for the blog, in one small module:
  theme switch (circular reveal), header hide-on-scroll, mobile menu,
  button effects, scroll reveals, code-block bars, reading progress, TOC tracking.
*/

type Theme = 'light' | 'dark'
const html = document.documentElement
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
html.classList.add('js')

/* ---------- theme ---------- */
let lastAnim: Animation | null = null
function applyTheme(next: Theme | 'toggle', origin?: { x: number; y: number }) {
  const target: Theme = next === 'toggle' ? (html.dataset.theme === 'dark' ? 'light' : 'dark') : next
  if (html.dataset.theme === target) return
  const commit = () => {
    html.dataset.theme = target
    try {
      localStorage.setItem('theme', target)
    } catch {}
  }
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
  }
  if (!doc.startViewTransition || reduce) return commit()
  const x = origin?.x ?? innerWidth - 80
  const y = origin?.y ?? 32
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const toDark = target === 'dark'
  html.dataset.vt = toDark ? 'to-dark' : 'to-light'
  lastAnim?.cancel()
  const vt = doc.startViewTransition(commit)
  vt.ready.then(() => {
    const small = `circle(0px at ${x}px ${y}px)`
    const big = `circle(${r}px at ${x}px ${y}px)`
    lastAnim = html.animate(
      { clipPath: toDark ? [small, big] : [big, small] },
      {
        duration: 750,
        easing: 'cubic-bezier(0.62, 0.05, 0.01, 0.99)',
        pseudoElement: toDark ? '::view-transition-new(root)' : '::view-transition-old(root)',
        fill: 'forwards',
      },
    )
  })
  vt.finished.finally(() => {
    lastAnim?.cancel()
    lastAnim = null
    delete html.dataset.vt
  })
}
document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const r = btn.getBoundingClientRect()
    applyTheme('toggle', { x: r.left + r.width / 2, y: r.top + r.height / 2 })
  })
})
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (!localStorage.getItem('theme')) applyTheme(e.matches ? 'dark' : 'light')
})

/* ---------- header: surface after scroll, hide on scroll down ---------- */
const header = document.querySelector<HTMLElement>('[data-header]')
let lastY = scrollY
addEventListener(
  'scroll',
  () => {
    const y = scrollY
    header?.classList.toggle('is-scrolled', y > 8)
    const menuOpen = html.classList.contains('menu-open')
    header?.classList.toggle('is-hidden', !menuOpen && y > 300 && y > lastY)
    lastY = y
  },
  { passive: true },
)

/* ---------- mobile menu ---------- */
const menu = document.getElementById('mobile-nav')
const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]')
const setMenu = (open: boolean) => {
  if (!menu || !menuBtn) return
  menu.dataset.open = String(open)
  menu.toggleAttribute('inert', !open)
  menu.setAttribute('aria-hidden', String(!open))
  menuBtn.setAttribute('aria-expanded', String(open))
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  html.classList.toggle('menu-open', open)
}
menuBtn?.addEventListener('click', () => setMenu(menu?.dataset.open !== 'true'))
menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)))
addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false))

/* ---------- buttons: ripple + magnetic ---------- */
if (!reduce) {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('.btn')
      if (!btn) return
      const r = btn.getBoundingClientRect()
      const size = Math.hypot(r.width, r.height) * 2
      const dot = document.createElement('span')
      dot.className = 'btn-ripple'
      dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`
      btn.appendChild(dot)
      dot.addEventListener('animationend', () => dot.remove(), { once: true })
    },
    { passive: true },
  )
  if (matchMedia('(pointer: fine)').matches) {
    let active: HTMLElement | null = null
    const release = (b: HTMLElement) => {
      b.style.setProperty('--mx', '0px')
      b.style.setProperty('--my', '0px')
      b.classList.remove('is-magnet')
      if (active === b) active = null
    }
    document.addEventListener(
      'pointermove',
      (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('.btn')
        if (active && active !== btn) release(active)
        if (!btn) return
        active = btn
        const r = btn.getBoundingClientRect()
        btn.style.setProperty('--mx', `${((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 6}px`)
        btn.style.setProperty('--my', `${((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 5}px`)
        btn.classList.add('is-magnet')
      },
      { passive: true },
    )
    document.addEventListener('pointerout', (e) => {
      const btn = (e.target as HTMLElement).closest?.('.btn') as HTMLElement | null
      if (btn && !btn.contains(e.relatedTarget as Node)) release(btn)
    })
  }
}

/* ---------- scroll reveals ---------- */
const io = new IntersectionObserver(
  (entries) => {
    for (const en of entries) {
      if (en.isIntersecting) {
        en.target.classList.add('is-in')
        io.unobserve(en.target)
      }
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
)
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el))

/* ---------- code blocks: window bar with language + copy ---------- */
document.querySelectorAll<HTMLPreElement>('.prose pre.astro-code').forEach((pre) => {
  const lang = pre.dataset.language && pre.dataset.language !== 'plaintext' ? pre.dataset.language : 'text'
  const bar = document.createElement('div')
  bar.className = 'code-bar'
  bar.innerHTML = `<span><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>${lang}</span>`
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.className = 'code-copy'
  copy.textContent = 'Copy'
  copy.setAttribute('aria-label', `Copy ${lang} code`)
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.querySelector('code')?.innerText ?? '')
      copy.textContent = 'Copied'
      copy.classList.add('is-done')
      setTimeout(() => {
        copy.textContent = 'Copy'
        copy.classList.remove('is-done')
      }, 1800)
    } catch {
      copy.textContent = 'Press Ctrl+C'
    }
  })
  bar.appendChild(copy)
  pre.prepend(bar)
})

/* ---------- reading progress + table of contents ---------- */
const article = document.querySelector<HTMLElement>('[data-article]')
const bar = document.querySelector<HTMLElement>('[data-progress]')
if (article && bar) {
  const update = () => {
    const r = article.getBoundingClientRect()
    const total = r.height - innerHeight * 0.6
    const p = Math.min(1, Math.max(0, -r.top / (total || 1)))
    bar.style.transform = `scaleX(${p})`
  }
  update()
  addEventListener('scroll', update, { passive: true })
  addEventListener('resize', update)
}
const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc] a')]
if (tocLinks.length) {
  const heads = tocLinks
    .map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
    .filter(Boolean) as HTMLElement[]
  const mark = () => {
    let current = heads[0]?.id
    for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.3) current = h.id
    tocLinks.forEach((a) => a.classList.toggle('is-active', decodeURIComponent(a.hash.slice(1)) === current))
  }
  mark()
  addEventListener('scroll', mark, { passive: true })
}

/* ---------- share: copy link ---------- */
document.querySelectorAll<HTMLButtonElement>('[data-copy-link]').forEach((b) => {
  b.addEventListener('click', async () => {
    const label = b.querySelector('[data-label]')
    try {
      await navigator.clipboard.writeText(location.href)
      if (label) label.textContent = 'Link copied'
      setTimeout(() => label && (label.textContent = 'Copy link'), 1800)
    } catch {}
  })
})

// TOC: collapsed by default on small screens so the article starts above the fold.
if (window.matchMedia('(max-width: 1099px)').matches) {
  document.querySelectorAll<HTMLDetailsElement>('.toc-box').forEach((d) => (d.open = false));
}

/* ---------- back to top: same speed on any page length, any browser ---------- */
let toTopRaf = 0
const cancelToTop = () => cancelAnimationFrame(toTopRaf)
document.addEventListener('click', (e) => {
  const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('[data-to-top]')
  if (!link) return
  e.preventDefault()
  cancelToTop()
  const start = scrollY
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const done = () => {
    // Return keyboard and screen-reader focus to the start of the page.
    const target = document.getElementById('top')
    target?.focus({ preventScroll: true })
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  }
  if (reduce || start < 2) {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    return done()
  }
  // 450 to 900ms depending on distance, ease-in-out cubic.
  const duration = Math.min(900, 450 + start / 12)
  const t0 = performance.now()
  const html = document.documentElement
  const prev = html.style.scrollBehavior
  html.style.scrollBehavior = 'auto' // don't let CSS smooth-scroll fight each frame
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / duration)
    const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    window.scrollTo(0, Math.round(start * (1 - k)))
    if (t < 1) toTopRaf = requestAnimationFrame(step)
    else {
      html.style.scrollBehavior = prev
      done()
    }
  }
  toTopRaf = requestAnimationFrame(step)
  // The reader takes over if they scroll or touch mid-animation.
  const stop = () => {
    cancelToTop()
    html.style.scrollBehavior = prev
  }
  addEventListener('wheel', stop, { once: true, passive: true })
  addEventListener('touchstart', stop, { once: true, passive: true })
})
