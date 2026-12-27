/*
 * Depth-effect prototype (?parallax=1). Loaded ONLY when the pre-paint script in
 * BaseLayout.astro finds the opt-in flag; without it this file is never requested.
 *
 * What it does: for the few pictures listed in manifest.json, a stage is laid
 * exactly over the page's own <img> and moves parts of the picture by a few
 * pixels as the page scrolls. The <img> itself is never touched.
 *
 *   layers  a cut-out of the foreground (original pixels) slides over the
 *           original; a thin inpainted "patch" ring hides what the slide reveals.
 *   warp    WebGL: the original's own pixels are displaced by a small depth map
 *           (nothing invented, some pixels stretched).
 *
 * Integrity rules kept here:
 *   - offset 0 (the neutral scroll position), "show flat", print, no-JS and
 *     prefers-reduced-motion all show the untouched <img>: the stage is hidden.
 *   - motion is tied to scroll position only; transform / one GL draw per frame.
 *   - assets are requested lazily, when a listed picture comes near the viewport.
 *
 * Assets + numbers: src/scripts/parallax/README.md
 */
(() => {
  const root = document.documentElement;
  const want = root.getAttribute('data-parallax'); // '1' | 'layers' | 'warp'
  if (!want || window.__plx) return;
  window.__plx = true;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const TRAVEL = 0.6;    // viewport heights of scrolling from neutral to full offset
  const DEADBAND = 0.03; // around neutral the original <img> is shown, untouched
  const cs = (root.lang || '').toLowerCase().startsWith('cs');
  const TXT = cs
    ? {
        on: 'Zobrazeno s jemným efektem hloubky při posouvání; samotný obraz je nezměněn. Kliknutím zobrazíte obraz bez efektu.',
        off: 'Zobrazeno bez efektu (původní obraz). Kliknutím efekt hloubky zapnete.',
        tipOn: 'Efekt hloubky zapnut',
        tipOff: 'Bez efektu — původní obraz',
      }
    : {
        on: 'Shown with a slight depth effect on scroll; the picture itself is unaltered. Click to see it flat.',
        off: 'Shown flat (the original picture). Click to turn the depth effect back on.',
        tipOn: 'Depth effect on',
        tipOff: 'Flat — the original picture',
      };

  const css = document.createElement('style');
  css.textContent = `
.plx-stage{position:absolute;overflow:hidden;pointer-events:none;visibility:hidden;contain:strict}
.plx-stage>img,.plx-stage>canvas{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;border-radius:0;box-shadow:none;background:none;display:block}
.plx-stage>img{will-change:transform}
.plx-btn{position:absolute;z-index:1;width:1.5rem;height:1.5rem;padding:0;border:0;border-radius:50%;background:rgba(20,16,12,.55);color:#fff;opacity:.5;cursor:pointer;display:grid;place-items:center;transition:opacity .15s}
.plx-btn:hover,.plx-btn:focus-visible{opacity:1}
.plx-btn[aria-pressed="true"]{opacity:.8;background:rgba(20,16,12,.8)}
.plx-btn svg{width:.875rem;height:.875rem}
.plx-tip{position:absolute;z-index:1;padding:.2rem .5rem;border-radius:.25rem;background:rgba(20,16,12,.85);color:#fff;font:500 .6875rem/1.3 var(--font-sans,system-ui,sans-serif);white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s}
.plx-tip.is-on{opacity:1}
@media print{.plx-stage,.plx-btn,.plx-tip{display:none!important}}
@media (prefers-reduced-motion:reduce){.plx-stage,.plx-btn,.plx-tip{display:none!important}}`;
  document.head.appendChild(css);

  const items = [];
  let manifest = null;
  let ticking = false;

  const keyOf = (img) => {
    try { return new URL(img.currentSrc || img.src, location.href).pathname; } catch (e) { return ''; }
  };

  function load(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.decoding = 'async';
      im.alt = '';
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }

  // ---- warp renderer -------------------------------------------------------
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D img,dep;uniform float s;
void main(){float y=v.y;
  for(int i=0;i<4;i++){float d=texture2D(dep,vec2(v.x,y)).r;y=v.y-s*(d-.5)*2.;}
  gl_FragColor=texture2D(img,vec2(v.x,y));}`;

  function makeWarp(it, depthImg) {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) return null;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit, source) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      return t;
    };
    gl.uniform1i(gl.getUniformLocation(pr, 'img'), 0);
    gl.uniform1i(gl.getUniformLocation(pr, 'dep'), 1);
    const uS = gl.getUniformLocation(pr, 's');
    let imgTex = null;
    tex(1, depthImg);
    const api = {
      el: canvas,
      // The picture is resampled to the displayed size by the browser first, so
      // the GL pass only displaces. It is decoded from its own copy of the file
      // (HTTP cache), not from the page's <img>: drawing the <img> itself makes
      // Chromium re-raster it through another scaling path (levels shift by a
      // few 1/255), and the <img> must stay exactly as the page renders it.
      resize(w, h) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
        if (api.W === W && api.H === H) return;
        api.W = W; api.H = H;
        api.src().then((blob) => createImageBitmap(blob, { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' })).then((bmp) => {
          if (api.W !== W || api.H !== H) return;
          canvas.width = W; canvas.height = H;
          if (imgTex) gl.deleteTexture(imgTex);
          imgTex = tex(0, bmp);
          bmp.close && bmp.close();
          gl.viewport(0, 0, W, H);
          api.last = null; it.last = null; schedule();
        }).catch(() => { it.dead = true; it.stage.style.visibility = 'hidden'; });
      },
      src() {
        if (!api.blob) api.blob = fetch(it.img.currentSrc || it.img.src).then((r) => r.blob());
        return api.blob;
      },
      draw(t) {
        if (!imgTex) return false;
        const s = Math.round(t * it.cfg.amp * 0.5 * 20000) / 20000;
        if (s === api.last) return true;
        api.last = s;
        gl.uniform1f(uS, s);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return true;
      },
      last: null,
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); it.dead = true; it.stage.style.visibility = 'hidden'; });
    return api;
  }

  // ---- per-picture setup ---------------------------------------------------
  function place(it) {
    const r = it.img.getBoundingClientRect(), h = it.host.getBoundingClientRect();
    const x = r.left - h.left - it.host.clientLeft, y = r.top - h.top - it.host.clientTop;
    Object.assign(it.stage.style, { left: x + 'px', top: y + 'px', width: r.width + 'px', height: r.height + 'px' });
    // top right: signatures sit in the bottom corners
    Object.assign(it.btn.style, { left: x + r.width - 30 + 'px', top: y + 6 + 'px' });
    Object.assign(it.tip.style, { right: h.width - (x + r.width) + 36 + 'px', top: y + 7 + 'px' });
    it.h = r.height;
    // Neutral point: where the picture sits when the page is at the top, if it
    // is on screen then (so a freshly opened page shows the original);
    // otherwise the middle of the viewport.
    const centreDoc = r.top + window.scrollY + r.height / 2;
    it.neutral = centreDoc < window.innerHeight ? centreDoc : window.innerHeight / 2;
    if (it.warp) it.warp.resize(r.width, r.height);
  }

  async function setup(img, cfg, mode) {
    let host = img.closest('figure') || img.parentElement;
    if (host.tagName === 'A' || host.tagName === 'PICTURE') host = host.parentElement;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const stage = document.createElement('div');
    stage.className = 'plx-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.style.borderRadius = getComputedStyle(img).borderRadius;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plx-btn';
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="m2 13 10 5 10-5"/></svg>';
    const tip = document.createElement('span');
    tip.className = 'plx-tip';
    tip.setAttribute('role', 'status');
    const it = { img, cfg, mode, host, stage, btn, tip, flat: false, ready: false, near: false, h: 0, neutral: 0, last: null };
    const label = () => { btn.title = it.flat ? TXT.off : TXT.on; btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-pressed', String(it.flat)); };
    label();
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      it.flat = !it.flat; label(); it.last = null; schedule();
      tip.textContent = it.flat ? TXT.tipOff : TXT.tipOn;
      tip.classList.add('is-on');
      clearTimeout(it.tipTimer);
      it.tipTimer = setTimeout(() => tip.classList.remove('is-on'), 2500);
    });
    host.append(stage, btn, tip);
    items.push(it);

    const base = manifest.base + cfg.dir + '/';
    try {
      if (!img.complete) await new Promise((res) => img.addEventListener('load', res, { once: true }));
      if (mode === 'warp') {
        const depth = await load(base + 'depth.webp');
        it.warp = makeWarp(it, depth);
        if (!it.warp) throw new Error('no webgl');
        stage.append(it.warp.el);
      } else {
        const [patch, fg] = await Promise.all([load(base + 'patch.webp'), load(base + 'fg.webp')]);
        it.fg = fg;
        stage.append(patch, fg);
      }
    } catch (e) {
      it.dead = true; // the untouched <img> stays; nothing else to do
      btn.remove(); tip.remove();
      return;
    }
    place(it);
    new ResizeObserver(() => { place(it); it.last = null; schedule(); }).observe(img);
    it.ready = true;
    schedule();
  }

  // ---- scroll → offset -----------------------------------------------------
  function frame() {
    ticking = false;
    const vh = window.innerHeight;
    for (const it of items) {
      if (!it.ready || it.dead) continue;
      let t = 0;
      if (it.near && !it.flat && !reduced.matches) {
        const r = it.img.getBoundingClientRect();
        const raw = (r.top + r.height / 2 - it.neutral) / (vh * TRAVEL);
        const m = Math.min(1, Math.max(0, (Math.abs(raw) - DEADBAND) / (1 - DEADBAND)));
        t = Math.sign(raw) * m;
      }
      // Test hook (screenshots): window.__plxT = -1…1 pins the offset.
      if (typeof window.__plxT === 'number' && !it.flat && !reduced.matches) t = Math.max(-1, Math.min(1, window.__plxT));
      if (t === it.last) continue;
      it.last = t;
      if (t === 0) { it.stage.style.visibility = 'hidden'; continue; }
      if (it.warp) { if (!it.warp.draw(t)) { it.last = null; it.stage.style.visibility = 'hidden'; continue; } }
      else it.fg.style.transform = 'translate3d(0,' + (t * it.cfg.amp * it.h).toFixed(2) + 'px,0)';
      it.stage.style.visibility = 'visible';
    }
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  async function init() {
    if (reduced.matches) return; // nothing is requested; the page stays as it is
    manifest = await (await fetch('/parallax/manifest.json')).json();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const img = e.target;
        let it = items.find((i) => i.img === img);
        if (!it && e.isIntersecting) {
          const cfg = manifest.images[keyOf(img)];
          const forced = img.getAttribute('data-parallax-mode') || (want === 'layers' || want === 'warp' ? want : null);
          setup(img, cfg, forced || cfg.mode);
          it = items.find((i) => i.img === img);
        }
        if (it) { it.near = e.isIntersecting; it.last = null; }
      }
      schedule();
    }, { rootMargin: '300px 0px' });
    const scan = () => {
      for (const img of document.querySelectorAll('img')) {
        if (img.__plx) continue;
        const go = () => { if (!img.__plx && manifest.images[keyOf(img)]) { img.__plx = true; io.observe(img); } };
        if (img.currentSrc || img.complete) go(); else img.addEventListener('load', go, { once: true });
        go();
      }
    };
    scan();
    document.addEventListener('astro:page-load', scan);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => { for (const it of items) if (it.ready) { place(it); it.last = null; } schedule(); }, { passive: true });
    reduced.addEventListener('change', () => { for (const it of items) it.last = null; schedule(); });
  }

  window.__plxKick = () => { for (const it of items) it.last = null; schedule(); };
  window.__plxItems = items;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
