// Builder: rich help for a field or step (#122). Text with a small markup
// (blank line, "- " list, [label](https://...)), and an image uploaded here
// and saved with the module as a data URL, with required alt text.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { FieldHelp } from '@/lib/forms/types';
import { HELP_IMAGE_MAX_CHARS } from '@/lib/forms/validation';

interface HelpEditorProps {
  idBase: string;
  textLabel: string;
  help: FieldHelp | undefined;
  onChange: (help: FieldHelp | undefined) => void;
}

const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

// Drops empty parts so a saved schema carries only what was set.
function tidy(help: FieldHelp): FieldHelp | undefined {
  const out: FieldHelp = {
    ...(help.text ? { text: help.text } : {}),
    ...(help.image ? { image: help.image } : {}),
  };
  return out.text || out.image ? out : undefined;
}

// Sets or clears the help of a field or step (a saved one never carries `help: undefined`).
export function withHelp<T extends { help?: FieldHelp }>(item: T, help: FieldHelp | undefined): T {
  const { help: _dropped, ...rest } = item;
  return (help ? { ...rest, help } : rest) as T;
}

export function HelpEditor({ idBase, textLabel, help = {}, onChange }: HelpEditorProps) {
  const [imageError, setImageError] = useState('');
  const update = (change: Partial<FieldHelp>) => onChange(tidy({ ...help, ...change }));

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const src = await readAsDataUrl(file).catch(() => '');
    if (!src) return setImageError('The image could not be read. Try another file.');
    if (src.length > HELP_IMAGE_MAX_CHARS) return setImageError('The image is too large (at most about 500 KB).');
    setImageError('');
    update({ image: { src, alt: help.image?.alt ?? '' } });
  };

  const altId = `${idBase}-help-alt`;
  const missingAlt = !!help.image && !help.image.alt.trim();

  return (
    <div className="space-y-2">
      <div>
        <Label htmlFor={`${idBase}-help-text`} className="text-xs">{textLabel}</Label>
        <Textarea
          id={`${idBase}-help-text`}
          value={help.text ?? ''}
          onChange={(e) => update({ text: e.target.value })}
          rows={3}
          aria-describedby={`${idBase}-help-hint`}
          className="bg-card text-xs"
        />
        <p id={`${idBase}-help-hint`} className="text-xs text-muted-foreground">
          Blank line for a new paragraph, &quot;- &quot; for a list item, [label](https://...) for a link.
        </p>
      </div>
      <div>
        <Label htmlFor={`${idBase}-help-image`} className="text-xs">Help image</Label>
        <Input
          id={`${idBase}-help-image`}
          type="file"
          accept={IMAGE_TYPES}
          onChange={(e) => upload(e.target.files?.[0])}
          aria-describedby={imageError ? `${idBase}-help-image-error` : undefined}
          className="bg-card text-xs"
        />
        {imageError && <p id={`${idBase}-help-image-error`} role="alert" className="text-xs text-destructive">{imageError}</p>}
      </div>
      {help.image && (
        <div className="space-y-2">
          <img src={help.image.src} alt={help.image.alt} className="max-h-32 rounded-md border border-border" />
          <Label htmlFor={altId} className="text-xs">Alt text (required)</Label>
          <Input
            id={altId}
            value={help.image.alt}
            onChange={(e) => update({ image: { ...help.image!, alt: e.target.value } })}
            aria-invalid={missingAlt}
            aria-describedby={missingAlt ? `${altId}-error` : undefined}
            className="bg-card text-xs"
          />
          {missingAlt && <p id={`${altId}-error`} className="text-xs text-destructive">Describe the image for screen reader users.</p>}
          <Button variant="outline" size="sm" onClick={() => update({ image: undefined })}>Remove image</Button>
        </div>
      )}
    </div>
  );
}
