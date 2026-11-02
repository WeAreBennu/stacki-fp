// Turns a snake_case field or step id into a readable label, e.g.
// "purchase_order_number" -> "Purchase order number".
export function humanize(id: string): string {
  const words = id.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
