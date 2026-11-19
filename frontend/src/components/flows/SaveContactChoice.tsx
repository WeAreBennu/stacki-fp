// The "Save these changes to my account" checkbox above Submit (#125), shown
// only when the header's phone or secondary contact differ from the account.
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { ContactSaveBack } from './useContactSaveBack';

const ID = 'save-contact-to-account';

export function SaveContactChoice({ choice }: { choice: ContactSaveBack }) {
  if (!choice.offered) return null;
  return (
    <div className="flex items-start gap-3 rounded-md border border-border bg-card p-4">
      <Checkbox
        id={ID}
        checked={choice.checked}
        onCheckedChange={(next) => choice.setChecked(next === true)}
        aria-describedby={`${ID}-help`}
        className="mt-0.5"
      />
      <div className="flex flex-col gap-1">
        <Label htmlFor={ID} className="text-sm font-semibold">Save these changes to my account</Label>
        <p id={`${ID}-help`} className="text-sm text-muted-foreground">
          Your phone and secondary contact on this build sheet differ from your account. Tick to use them for your next build sheets too.
        </p>
      </div>
    </div>
  );
}
