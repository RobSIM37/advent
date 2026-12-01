const CALENDAR_COLUMNS = 5;
const BOX_COLORS = ["red", "green", "blue", "white"];
const RIBBON_COLORS = ["gold", "silver", "green", "red", "blue", "white"];

const pickColor = (colors) => colors[Math.floor(Math.random() * colors.length)];

const createWindow = (day, boxColor, openedDays, onOpenDay) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.day = day.day;
  button.dataset.box = boxColor;
  button.dataset.ribbon = pickColor(RIBBON_COLORS.filter((color) => color !== boxColor));

  const label = document.createElement("span");
  label.className = "window__label";
  label.textContent = day.day;

  const status = document.createElement("span");
  status.className = "window__status";
  button.append(label, status);

  let currentDay = day;
  const updateDay = (updatedDay) => {
    currentDay = updatedDay;
    button.disabled = !currentDay.unlocked;
    button.style.removeProperty("--video-thumbnail");
    let accessibleStatus;
    if (button.disabled) {
      button.className = "window window--locked";
      status.textContent = "Locked";
      accessibleStatus = "locked";
    } else if (openedDays.has(currentDay.day)) {
      button.className = "window window--opened";
      if (currentDay.videoId) {
        const videoId = encodeURIComponent(currentDay.videoId);
        button.style.setProperty("--video-thumbnail", `url("https://i.ytimg.com/vi/${videoId}/mqdefault.jpg")`);
      }
      status.textContent = "";
      accessibleStatus = "opened. Watch again.";
    } else {
      button.className = "window window--ready";
      status.textContent = "Open";
      accessibleStatus = "open present";
    }
    button.classList.toggle("window--highlighted", currentDay.highlight);
    button.setAttribute("aria-label", `December ${currentDay.day}, ${accessibleStatus}`);
  };

  updateDay(day);
  button.addEventListener("click", () => {
    if (currentDay.unlocked) onOpenDay(currentDay.day, button);
  });

  return { button, updateDay };
};

export const renderCalendar = ({ gridEl, days, openedDays, onOpenDay }) => {
  const updateWindows = new Map();
  const buttons = [];
  days.forEach((day, index) => {
    const leftColor = index % CALENDAR_COLUMNS === 0 ? undefined : buttons[index - 1].dataset.box;
    const aboveColor = buttons[index - CALENDAR_COLUMNS]?.dataset.box;
    const boxColor = pickColor(BOX_COLORS.filter((color) => color !== leftColor && color !== aboveColor));
    const { button, updateDay } = createWindow(day, boxColor, openedDays, onOpenDay);
    updateWindows.set(day.day, updateDay);
    buttons.push(button);
  });
  gridEl.style.setProperty("--calendar-columns", CALENDAR_COLUMNS);
  gridEl.replaceChildren(...buttons);

  return (updatedDays) => {
    updatedDays.forEach((day) => updateWindows.get(day.day)?.(day));
  };
};
