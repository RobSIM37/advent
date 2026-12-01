const DECEMBER = 11;
const PRESENT_COUNT = 25;
const DAY_MS = 24 * 60 * 60 * 1000;

export const buildDays = (videoPool, now = new Date()) => {
  const unlockedThrough = now.getMonth() === DECEMBER ? now.getDate() : 0;
  return Array.from({ length: PRESENT_COUNT }, (_, index) => {
    const dayNumber = index + 1;
    const entry = videoPool[index % videoPool.length];
    const videoId = typeof entry === "string" ? entry : entry?.content;
    return {
      day: dayNumber,
      unlocked: dayNumber <= unlockedThrough,
      highlight: entry?.highlight === true,
      title: `Window ${dayNumber}`,
      message: videoId,
      videoId,
    };
  });
};

export const getCalendarState = (videoPool, now = new Date()) => {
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
  };
};
