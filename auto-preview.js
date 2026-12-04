/* V.F: one muted preview at a time.
   First preview starts after 4 seconds of visibility.
   Scrolling away pauses it; returning resumes at the same position immediately. */
(() => {
  const DELAY_MS = 4000;
  const MIN_VISIBLE = 0.65;
  const entries = new Map();
  let observer = null;
  let focused = null;
  let timer = null;
  let generation = 0;

  function stop(entry, unload = false) {
    if (!entry) return;
    if (!entry.media.paused) entry.media.pause();
    if (unload) {
      entry.media.removeAttribute('src');
      entry.media.load();
      if (entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
      entry.objectUrl = null;
      entry.stage.classList.remove('previewing');
    }
  }

  function choose(next) {
    if (next === focused) return;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    ++generation; // Invalidate any previous in-flight signed URL request.
    stop(focused);
    focused = next;
    if (!next || document.hidden) return;
    const requestId = generation;
    if (next.attempted && next.media.src) {
      // Resume the same muted preview at its saved position without another delay.
      next.media.muted = true;
      next.media.play().then(() => {
        if (requestId !== generation || focused !== next || document.hidden ||
            next.ratio < MIN_VISIBLE || !next.stage.isConnected) stop(next);
      }).catch(() => {
        if (requestId === generation && focused === next) {
          next.hint.textContent = 'Tap Play to continue';
        }
      });
    } else if (!next.attempted) {
      timer = setTimeout(() => begin(next, requestId), DELAY_MS);
    }
  }

  function pick() {
    if (document.hidden) return choose(null);
    // Never allow a muted tile preview to interrupt intentional full playback.
    const manualVideoPlaying = Array.from(document.querySelectorAll('video')).some(
      video => !video.paused && !video.classList.contains('inline-preview')
    );
    if (manualVideoPlaying) return choose(null);
    const visible = Array.from(entries.values()).filter(e => e.ratio >= MIN_VISIBLE && e.stage.isConnected);
    visible.sort((a, b) => b.ratio - a.ratio || a.order - b.order);
    choose(visible[0] || null);
  }

  async function begin(entry, requestId) {
    timer = null;
    if (requestId !== generation || focused !== entry || document.hidden ||
        !entry.stage.isConnected || entry.ratio < MIN_VISIBLE) return;
    entry.attempted = true; // Autoplay once only; manual Play always remains available.
    try {
      const url = await entry.getUrl();
      if (requestId !== generation || focused !== entry || document.hidden ||
          !entry.stage.isConnected || entry.ratio < MIN_VISIBLE) {
        if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
        return;
      }
      entry.objectUrl = url.startsWith('blob:') ? url : null;
      entry.media.muted = true;
      entry.media.defaultMuted = true;
      entry.media.playsInline = true;
      entry.media.setAttribute('muted', '');
      entry.media.setAttribute('playsinline', '');
      entry.media.src = url;
      entry.media.hidden = false;
      entry.media.load();
      await entry.media.play(); // Muted inline autoplay is allowed by most mobile browsers.
      if (requestId !== generation || focused !== entry || document.hidden ||
          entry.ratio < MIN_VISIBLE) { stop(entry); return; }
      entry.stage.classList.add('previewing');
      entry.hint.textContent = 'Muted preview · Play for sound';
    } catch (error) {
      if (requestId !== generation) return;
      stop(entry, true);
      entry.media.hidden = true;
      entry.hint.textContent = 'Preview unavailable · Tap Play';
    }
  }

  function ensureObserver() {
    if (observer || typeof IntersectionObserver === 'undefined') return;
    observer = new IntersectionObserver(changes => {
      for (const item of changes) {
        const entry = entries.get(item.target);
        if (entry) entry.ratio = item.intersectionRatio;
      }
      pick();
    }, { threshold: [0, 0.25, 0.5, 0.65, 0.75, 1] });
  }

  function watch(stage, media, hint, getUrl) {
    if (!stage || !media || !hint || typeof getUrl !== 'function') return;
    ensureObserver();
    if (!observer) return; // Fall back to manual Play where IntersectionObserver is unavailable.
    const entry = { stage, media, hint, getUrl, ratio: 0, attempted: false,
      objectUrl: null, order: entries.size };
    entries.set(stage, entry);
    observer.observe(stage);
  }

  function clear(container) {
    for (const [stage, entry] of entries) {
      if (!container.contains(stage)) continue;
      if (focused === entry) choose(null);
      observer?.unobserve(stage);
      stop(entry, true);
      entries.delete(stage);
    }
    pick();
  }

  function cancel() {
    choose(null); // Explicit manual Play cancels pending muted previews.
  }

  document.addEventListener('play', event => {
    // Tapping Play in a normal player takes priority over every scheduled preview.
    if (!event.target.classList?.contains('inline-preview')) choose(null);
  }, true);
  document.addEventListener('visibilitychange', pick);
  window.addEventListener('pagehide', () => choose(null));
  window.addEventListener('scroll', pick, { passive: true });
  window.addEventListener('resize', pick, { passive: true });

  window.VFAutoPreview = { watch, clear, cancel };
})();
