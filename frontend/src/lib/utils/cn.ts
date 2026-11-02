import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The brand type scale (text-display, text-title-1..4, text-mark) are font
// sizes, so tailwind-merge must not drop them as colours next to text-*.
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ['display', 'title-1', 'title-2', 'title-3', 'title-4', 'mark'] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
