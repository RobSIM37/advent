export const createHero = ({
  calendarHome,
  heroEl,
  heroDay,
  heroPlayer,
  autoplay,
  onVideoShown,
}) => {
  const showPresent = (day, firstOpening, { box, ribbon } = {}) => {
    const videoId = encodeURIComponent(day.videoId);
    heroDay.textContent = `December ${day.day}`;

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=${autoplay ? 1 : 0}&playsinline=1&rel=0`;
    iframe.title = `December ${day.day} present video on YouTube`;
    iframe.allow =
      "accelerometer; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture";
    if (autoplay) iframe.allow += "; autoplay";
    iframe.allowFullscreen = true;

    const showVideo = () => {
      heroPlayer.replaceChildren(iframe);
      if (day.videoId) onVideoShown(day.videoId);
    };

    calendarHome.hidden = true;
    heroEl.hidden = false;
    window.scrollTo(0, 0);
    heroDay.focus({ preventScroll: true });

    if (firstOpening) {
      const wrapping = document.createElement("div");
      wrapping.className = "hero__wrapping";
      wrapping.setAttribute("aria-hidden", "true");
      if (box && ribbon) {
        wrapping.dataset.box = box;
        wrapping.dataset.ribbon = ribbon;
      }
      heroPlayer.replaceChildren(wrapping);
      const animations = wrapping.getAnimations({ subtree: true });
      if (animations.length) {
        Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
          if (wrapping.parentNode === heroPlayer) showVideo();
        });
        return;
      }
    }

    showVideo();
  };

  const clearPlayer = () => heroPlayer.replaceChildren();

  const showCalendar = (focusTarget, scrollY) => {
    clearPlayer();
    heroEl.hidden = true;
    calendarHome.hidden = false;
    focusTarget.focus({ preventScroll: true });
    window.scrollTo(0, scrollY);
  };

  return { showPresent, showCalendar, clearPlayer };
};
