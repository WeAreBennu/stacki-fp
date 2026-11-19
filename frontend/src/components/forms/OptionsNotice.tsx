// Live region for a field with conditional options (#117). It is always in
// the page so screen readers hear each change: a cleared choice and why (also
// shown on screen), or a new count of available choices (screen readers only).
interface OptionsNoticeProps {
  id: string;
  text: string;
  cleared: boolean;
}

export function OptionsNotice({ id, text, cleared }: OptionsNoticeProps) {
  return (
    <p id={id} role="status" className={cleared ? 'text-xs font-semibold text-foreground' : 'sr-only'}>
      {text}
    </p>
  );
}
