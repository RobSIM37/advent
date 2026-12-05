import { getVideoThumbnailUrl } from "../content/videos.js";

export const createFeaturedPresent = (openedDays, onOpenDay) => {
  const section = document.getElementById("featured-present");
  const title = document.getElementById("featured-title");
  const thumbnail = document.getElementById("featured-thumbnail");
  const action = document.getElementById("featured-action");

  thumbnail.addEventListener("load", () => {
    thumbnail.hidden = thumbnail.naturalWidth === 0;
  });
  thumbnail.addEventListener("error", () => {
    thumbnail.hidden = true;
  });

  const setThumbnail = (videoId) => {
    if (!videoId) return;
    const src = getVideoThumbnailUrl(videoId);
    if (thumbnail.src === src && thumbnail.naturalWidth > 0) return;
    thumbnail.hidden = true;
    thumbnail.src = src;
  };

  const updateFeaturedPresent = ({ days, daysUntilDecember, today }) => {
    const replay = today ? null : days.filter((day) => day.unlocked && openedDays.has(day.day)).pop();
    const featuredDay = today ?? replay;
    const isReplay = featuredDay && openedDays.has(featuredDay.day);

    if (daysUntilDecember > 0) {
      const unit = daysUntilDecember === 1 ? "day" : "days";
      title.textContent = `${daysUntilDecember} ${unit} until December 1!`;
    } else if (today) {
      title.textContent = `December ${today.day}`;
    } else if (replay) {
      title.textContent = `Revisit December ${replay.day}`;
    } else {
      title.textContent = "Your December presents";
    }

    action.hidden = !featuredDay;
    action.dataset.featuredDay = featuredDay?.day ?? "";
    action.textContent = isReplay ? "Watch again" : "Open today’s present";
    action.onclick = featuredDay ? () => onOpenDay(featuredDay.day, action) : null;
    section.hidden = false;
  };

  return { updateFeaturedPresent, setThumbnail };
};
