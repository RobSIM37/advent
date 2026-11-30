const CATCH_UP_LIMIT = 3;

export const createFeaturedPresent = (openedDays, onOpenDay) => {
  const section = document.getElementById("featured-present");
  const title = document.getElementById("featured-title");
  const gift = document.getElementById("featured-gift");
  const action = document.getElementById("featured-action");
  const catchUp = document.getElementById("catch-up");
  const catchUpTitle = document.getElementById("catch-up-title");
  const catchUpDays = document.getElementById("catch-up-days");
  const catchUpMore = document.getElementById("catch-up-more");

  return ({ days, daysUntilDecember, today, available }) => {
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

    gift.classList.toggle("featured__gift--opened", Boolean(isReplay));
    action.hidden = !featuredDay;
    action.dataset.featuredDay = featuredDay?.day ?? "";
    action.textContent = isReplay ? "Watch again" : "Open today’s present";
    action.onclick = featuredDay ? () => onOpenDay(featuredDay.day, action) : null;
    section.hidden = false;

    const missed = available.filter((day) => day.day !== today?.day);
    catchUp.hidden = missed.length === 0;
    catchUpTitle.textContent = missed.length === 1
      ? "1 unopened present"
      : `${missed.length} unopened presents`;
    catchUpDays.replaceChildren(...missed.slice(0, CATCH_UP_LIMIT).map((day) => {
      const button = document.createElement("button");
      button.className = "button button--ghost";
      button.type = "button";
      button.textContent = `Dec ${day.day}`;
      button.setAttribute("aria-label", `Dec ${day.day}, open present`);
      button.addEventListener("click", () => onOpenDay(day.day, button));
      return button;
    }));
    catchUpMore.hidden = missed.length <= CATCH_UP_LIMIT;
  };
};
