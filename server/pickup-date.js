const pickupCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

export function currentPickupDate(now = new Date()) {
  const { year, month, day } = Object.fromEntries(
    pickupCalendar.formatToParts(now).map(({ type, value }) => [type, value])
  );
  return [year, month, day].join('-');
}
