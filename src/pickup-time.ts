export function localTimeInZone(value: string, timeZone: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error('Choose a valid pickup time.');
  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const target = Date.UTC(
    Number(yearText),
    Number(monthText) - 1,
    Number(dayText),
    Number(hourText),
    Number(minuteText),
  );
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  let candidate = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(candidate)).map(({ type, value: part }) => [type, part]),
    );
    const represented = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    candidate += target - represented;
  }

  const finalParts = Object.fromEntries(
    formatter.formatToParts(new Date(candidate)).map(({ type, value: part }) => [type, part]),
  );
  if (
    Number(finalParts.year) !== Number(yearText) ||
    Number(finalParts.month) !== Number(monthText) ||
    Number(finalParts.day) !== Number(dayText) ||
    Number(finalParts.hour) !== Number(hourText) ||
    Number(finalParts.minute) !== Number(minuteText)
  ) {
    throw new Error('That local time does not exist. Choose another pickup time.');
  }
  return new Date(candidate).toISOString();
}
