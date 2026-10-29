// Dates as a drawing would print them: YYYY-MM-DD, and YYYY-MM-DD HH:MM in
// local time, so they read the same wherever QP's customers are.

export const isoDate = (value: string | Date) => new Date(value).toLocaleDateString('en-CA');

export function isoDateTime(value: string | Date): string {
  const date = new Date(value);
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${isoDate(date)} ${time}`;
}
