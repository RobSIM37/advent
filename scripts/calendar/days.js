const DECEMBER = 11;
const PRESENT_COUNT = 25;
const DAY_MS = 24 * 60 * 60 * 1000;

export const buildDays = (videoPool, now = new Date()) => {
  const unlockedThrough = now.getMonth() === DECEMBER ? now.getDate() : 0;
  return Array.from({ length: PRESENT_COUNT }, (_, index) => {
    const dayNumber = index + 1;
    const videoId = videoPool[(dayNumber - 1) % videoPool.length];
    return {
      day: dayNumber,
      unlocked: dayNumber <= unlockedThrough,
      title: `Window ${dayNumber}`,
      message: videoId,
      videoId,
    };
  });
};

export const getCalendarState = (videoPool, openedDays, now = new Date()) => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();
  const days = buildDays(videoPool, now);
  // Compare local date labels in UTC so every calendar day has the same length.
  const daysUntilDecember = (Date.UTC(year, DECEMBER, 1) - Date.UTC(year, month, date)) / DAY_MS;

  return {
    days,
    daysUntilDecember: Math.max(0, daysUntilDecember),
    today: month === DECEMBER ? (days[date - 1] ?? null) : null,
    available: days.filter((day) => day.unlocked && !openedDays.has(day.day)),
  };
};
