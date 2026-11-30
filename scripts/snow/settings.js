import { loadSnowSettings, saveSnowSettings } from "../state/storage.js";
import { spawnSnow } from "./render.js";

export const createSnowSettingsController = ({ toggleButton, snowLayer }) => {
  const settings = loadSnowSettings();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrowScreen = window.matchMedia("(max-width: 640px)");
  let calendarVisible = false;

  const syncSnow = () => {
    if (settings.enabled && calendarVisible && !reduceMotion.matches) {
      spawnSnow(snowLayer, settings, narrowScreen.matches);
    } else {
      snowLayer.replaceChildren();
    }
  };

  toggleButton.setAttribute("aria-checked", settings.enabled);
  toggleButton.addEventListener("click", () => {
    settings.enabled = !settings.enabled;
    toggleButton.setAttribute("aria-checked", settings.enabled);
    saveSnowSettings(settings);
    syncSnow();
  });
  reduceMotion.addEventListener("change", syncSnow);
  narrowScreen.addEventListener("change", syncSnow);

  return (visible) => {
    if (calendarVisible === visible) return;
    calendarVisible = visible;
    syncSnow();
  };
};
