import { buildDays, getCalendarState } from "./calendar/days.js";
import { renderCalendar } from "./calendar/layout.js";
import { resolveVideoPool } from "./content/videos.js";
import { createHero } from "./hero/hero.js";
import { createSnowSettingsController } from "./snow/settings.js";
import {
  clearLocalStorage,
  LAST_WATCHED_VIDEO_KEY,
  loadLastWatchedVideo,
  loadOpened,
  saveLastWatchedVideo,
  saveOpened,
  STORAGE_KEY,
} from "./state/storage.js";
import { createFeaturedPresent } from "./ui/subtitle.js";

const calendarGrid = document.getElementById("calendar-grid");
const calendarHome = document.getElementById("calendar-home");
const calendarHeading = document.getElementById("calendar-heading");
const featuredAction = document.getElementById("featured-action");
const hero = document.getElementById("hero");
const heroDay = document.getElementById("hero-day");
const heroPlayer = document.getElementById("hero-player");
const heroBack = document.getElementById("hero-back");
const snowLayer = document.getElementById("snow-layer");
const snowToggle = document.getElementById("snow-toggle");

const startCalendar = (videoPool, { unlockAll, openAll, autoplay }, getNow = () => new Date()) => {
  const getCalendarDate = unlockAll ? () => new Date(getNow().getFullYear(), 11, 25) : getNow;
  const openedStorageKey = unlockAll ? `${STORAGE_KEY}-preview` : STORAGE_KEY;
  const lastWatchedStorageKey = unlockAll ? `${LAST_WATCHED_VIDEO_KEY}-preview` : LAST_WATCHED_VIDEO_KEY;
  const savedOpenedDays = loadOpened(openedStorageKey);
  const calendarDays = buildDays(videoPool, getCalendarDate());
  const openedDays = openAll
    ? new Set(calendarDays.map(({ day }) => day))
    : savedOpenedDays;
  const setSnowCalendarVisible = createSnowSettingsController({
    toggleButton: snowToggle,
    snowLayer,
  });
  let renderedDate;
  let renderedOpenedCount;
  let updateWindows;
  let midnightTimer;
  let activeDay;
  let calendarReturn;
  let backTimer;

  const openDay = (dayNumber, origin) => {
    if (activeDay !== undefined) return;

    const now = getCalendarDate();
    const day = buildDays(videoPool, now)[dayNumber - 1];
    if (day?.unlocked) {
      const adventCalendarReturn = {
        dayNumber,
        fromFeatured: origin === featuredAction,
        hash: location.hash,
        scrollY: window.scrollY,
      };
      // The calendar position is restored after its hidden layout is shown again.
      history.scrollRestoration = "manual";
      history.pushState({ adventCalendarReturn }, "", `#present-${dayNumber}`);
    }
    refreshCalendar(now, origin?.dataset);
  };
  const { updateFeaturedPresent, setThumbnail } = createFeaturedPresent(openedDays, openDay);
  // Older versions saved first openings in order, without recording replays.
  const lastOpenedDay = [...savedOpenedDays].reverse().find((day) => calendarDays[day - 1]?.videoId);
  setThumbnail(loadLastWatchedVideo(lastWatchedStorageKey) ?? calendarDays[lastOpenedDay - 1]?.videoId);
  const heroController = createHero({
    calendarHome,
    heroEl: hero,
    heroDay,
    heroPlayer,
    autoplay,
    onVideoShown: (videoId) => {
      saveLastWatchedVideo(videoId, lastWatchedStorageKey);
      setThumbnail(videoId);
    },
  });

  const replaceWithCalendarUrl = (hash = "") => {
    history.replaceState(null, "", location.pathname + location.search + hash);
  };

  const getReturnState = (dayNumber) => {
    const state = history.state?.adventCalendarReturn;
    return state?.dayNumber === dayNumber ? state : undefined;
  };

  const returnToCalendar = () => {
    if (activeDay === undefined || backTimer !== undefined) return;

    const returnState = getReturnState(activeDay);
    const replaceAndRestore = () => {
      replaceWithCalendarUrl(returnState?.hash ?? calendarReturn?.hash);
      refreshCalendar();
    };
    if (!returnState) {
      replaceAndRestore();
      return;
    }

    heroController.clearPlayer();
    // A legacy history traversal can land on a step created by the iframe.
    // If the top-level route stays put, reuse the current entry for the calendar.
    backTimer = setTimeout(replaceAndRestore, 300);
    if (window.navigation?.canGoBack) {
      const { committed, finished } = window.navigation.back();
      Promise.allSettled([committed, finished]);
    } else {
      history.back();
    }
  };

  const refreshCalendar = (now = getCalendarDate(), wrappingColors) => {
    clearTimeout(midnightTimer);
    const localDate = now.toDateString();
    const hash = location.hash;
    const requestedDay = Number(/^#present-([1-9]\d?)$/.exec(hash)?.[1]);
    const returnState = getReturnState(requestedDay);
    const state = getCalendarState(videoPool, now);
    const present = state.days[requestedDay - 1];
    const firstOpening = present?.unlocked && !openedDays.has(requestedDay);

    if (firstOpening) {
      openedDays.add(requestedDay);
      saveOpened(openedDays, openedStorageKey);
    }

    if (localDate !== renderedDate || openedDays.size !== renderedOpenedCount) {
      if (updateWindows) {
        updateWindows(state.days);
      } else {
        updateWindows = renderCalendar({
          gridEl: calendarGrid,
          days: state.days,
          openedDays,
          onOpenDay: openDay,
        });
      }
      renderedDate = localDate;
      renderedOpenedCount = openedDays.size;
      updateFeaturedPresent(state);
    }

    if (present?.unlocked) {
      if (activeDay !== requestedDay) {
        clearTimeout(backTimer);
        backTimer = undefined;
        calendarReturn = returnState ?? calendarReturn;
        activeDay = requestedDay;
        heroController.showPresent(present, firstOpening, wrappingColors);
      }
    } else {
      if (hash === "#present" || hash.startsWith("#present-")) replaceWithCalendarUrl();

      if (activeDay !== undefined || returnState) {
        const { dayNumber, fromFeatured, scrollY = 0 } = calendarReturn ?? returnState ?? {};
        const tile = calendarGrid.querySelector(`[data-day="${dayNumber}"]:enabled`);
        const featuredMatches = fromFeatured && !featuredAction.hidden
          && featuredAction.dataset.featuredDay === String(dayNumber);
        heroController.showCalendar(featuredMatches ? featuredAction : (tile ?? calendarHeading), scrollY);
        activeDay = undefined;
        calendarReturn = undefined;
        clearTimeout(backTimer);
        backTimer = undefined;
      }
    }

    setSnowCalendarVisible(!calendarHome.hidden);

    if (!unlockAll && !document.hidden) {
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnightTimer = setTimeout(syncCalendar, nextMidnight - now);
    }
  };

  const syncCalendar = () => refreshCalendar();
  heroBack.addEventListener("click", returnToCalendar);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) returnToCalendar();
  });
  document.addEventListener("visibilitychange", syncCalendar);
  window.addEventListener("pageshow", syncCalendar);
  window.addEventListener("focus", syncCalendar);
  window.addEventListener("popstate", syncCalendar);
  window.addEventListener("hashchange", syncCalendar);
  refreshCalendar();
};

const loadCalendarConfig = async () => {
  try {
    const response = await fetch("calendar.config.json", { cache: "no-cache" });
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
};

const init = async () => {
  const [videoPool, config] = await Promise.all([resolveVideoPool(), loadCalendarConfig()]);
  const openAll = config?.openAll === true;
  if (config?.clearLocalStorageOnLoad === true) clearLocalStorage();
  startCalendar(videoPool, {
    unlockAll: openAll || config?.unlockAll === true,
    openAll,
    autoplay: config?.autoplay === true,
  });
};

init();
