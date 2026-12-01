import { buildDays, getCalendarState } from "./calendar/days.js";
import { renderCalendar } from "./calendar/layout.js";
import { resolveVideoPool } from "./content/videos.js";
import { createHero } from "./hero/hero.js";
import { createSnowSettingsController } from "./snow/settings.js";
import { loadOpened, saveOpened, STORAGE_KEY } from "./state/storage.js";
import { createFeaturedPresent } from "./ui/subtitle.js";

const calendarGrid = document.getElementById("calendar-grid");
const calendarHome = document.getElementById("calendar-home");
const calendarHeading = document.getElementById("calendar-heading");
const featuredAction = document.getElementById("featured-action");
const hero = document.getElementById("hero");
const heroDay = document.getElementById("hero-day");
const heroPlayer = document.getElementById("hero-player");
const heroBack = document.getElementById("hero-back");
const heroYouTube = document.getElementById("hero-youtube");
const snowLayer = document.getElementById("snow-layer");
const snowToggle = document.getElementById("snow-toggle");

const unlockForTesting = true;
const preview = unlockForTesting || new URLSearchParams(location.search).get("preview") === "1";
const openedStorageKey = preview ? `${STORAGE_KEY}-preview` : STORAGE_KEY;
const openedDays = loadOpened(openedStorageKey);

const heroController = createHero({
  calendarHome,
  heroEl: hero,
  heroDay,
  heroPlayer,
  heroYouTube,
});

const setSnowCalendarVisible = createSnowSettingsController({
  toggleButton: snowToggle,
  snowLayer,
});

const startCalendar = (videoPool, getNow = () => new Date()) => {
  let renderedDate;
  let renderedOpenedCount;
  let updateWindows;
  let midnightTimer;
  let activeDay;
  let calendarReturn;
  let backTimer;

  const openDay = (dayNumber, origin) => {
    if (activeDay !== undefined) return;

    const now = getNow();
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
    refreshCalendar(now);
  };
  const updateFeaturedPresent = createFeaturedPresent(openedDays, openDay);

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

  const refreshCalendar = (now = getNow()) => {
    clearTimeout(midnightTimer);
    const localDate = now.toDateString();
    const hash = location.hash;
    const requestedDay = Number(/^#present-([1-9]\d?)$/.exec(hash)?.[1]);
    const returnState = getReturnState(requestedDay);
    const state = getCalendarState(videoPool, openedDays, now);
    const present = state.days[requestedDay - 1];
    const firstOpening = present?.unlocked && !openedDays.has(requestedDay);

    if (firstOpening) {
      openedDays.add(requestedDay);
      saveOpened(openedDays, openedStorageKey);
      state.available = state.available.filter((day) => day.day !== requestedDay);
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
        heroController.showPresent(present, firstOpening);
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

    if (!preview && !document.hidden) {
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

const init = async () => {
  const videoPool = await resolveVideoPool();
  const getPreviewDate = () => new Date(new Date().getFullYear(), 11, 25);
  startCalendar(videoPool, preview ? getPreviewDate : undefined);
};

init();
