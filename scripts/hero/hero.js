export const createHero = ({
  calendarHome,
  heroEl,
  heroDay,
  heroPlayer,
  heroYouTube,
}) => {
  const showPresent = (day, firstOpening) => {
    const videoId = encodeURIComponent(day.videoId);
    heroDay.textContent = `December ${day.day}`;
    heroYouTube.href = `https://www.youtube.com/watch?v=${videoId}`;

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0`;
    iframe.title = `December ${day.day} present video on YouTube`;
    iframe.allow =
      "accelerometer; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    heroPlayer.replaceChildren(iframe);
    if (firstOpening) {
      const wrapping = document.createElement("div");
      wrapping.className = "hero__wrapping";
      wrapping.setAttribute("aria-hidden", "true");
      heroPlayer.append(wrapping);
    }

    calendarHome.hidden = true;
    heroEl.hidden = false;
    window.scrollTo(0, 0);
    heroDay.focus({ preventScroll: true });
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
