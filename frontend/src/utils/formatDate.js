const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

// "2026-12-14T16:05:00.000Z" -> "14 Dec 2026, 9:35 pm" (in the user's own locale and time zone)
export const formatDateTime = (isoString) => {
  return dateTimeFormatter.format(new Date(isoString));
};
