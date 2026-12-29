/* Visionaryforge single-player and scroll-away playback guard.
   Applies to all current and future HTML5 video elements on the page. */
(() => {
  const MIN_VISIBLE_FRACTION = 0.5;

  function visibleFraction(video) {
    const rect = video.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return 0;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = window.innerHeight;
    const visibleWidth = Math.max(0, Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0));
    const visibleHeight = Math.max(0, Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0));
    return (visibleWidth * visibleHeight) / (rect.width * rect.height);
  }

  function isSystemPiP(media) {
    return document.pictureInPictureElement === media;
  }

  function pauseOffscreenVideos() {
    for (const video of document.querySelectorAll('video')) {
      if (!video.paused && !isSystemPiP(video) && visibleFraction(video) < MIN_VISIBLE_FRACTION) {
        video.pause();
      }
    }
  }

  // The HTMLMediaElement "play" event does not bubble, so use capture.
  // Also handles users pressing the native Play controls.
  document.addEventListener('play', event => {
    const current = event.target;
    if (!(current instanceof HTMLMediaElement)) return;
    for (const other of document.querySelectorAll('video,audio')) {
      if (other !== current && !other.paused) other.pause();
    }
  }, true);

  // Pause as soon as a playing video becomes mostly off-screen.
  // Do not automatically resume on scrolling back.
  window.addEventListener('scroll', pauseOffscreenVideos, { passive: true });
  window.addEventListener('resize', pauseOffscreenVideos, { passive: true });

  // Preserve only browser-confirmed PiP; ordinary background media still pauses.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    for (const media of document.querySelectorAll('video,audio')) {
      if (!media.paused && !isSystemPiP(media)) media.pause();
    }
  });
  window.addEventListener('pagehide', () => {
    for (const media of document.querySelectorAll('video,audio')) {
      if (!media.paused) media.pause();
    }
  });
})();
