// "Save these changes to my account" on the build sheet (#125). Offered when
// the header's person-level values (Your phone, the first secondary contact)
// differ from the user's saved ones and the page has an account to save to.
// When ticked, save() runs just before the order is sent, through the same
// audited route as My account; it answers an error text, or null when there
// was nothing to save or it was saved.

import { useState } from 'react';
import { headerContact, headerContactChanged } from '@/lib/flows/headerContact';
import type { FlowAnswers } from '@/lib/flows/types';
import { accountContactSchema } from '@/lib/validation/accountContact';
import { useFlowBackend, type FlowLoad } from './flowBackend';

const UNTICK = 'Fix them in Contacts, or untick "Save these changes to my account".';
export const SAVE_FAILED = `Your contact details could not be saved to your account. Try again, or untick "Save these changes to my account".`;

export interface ContactSaveBack {
  offered: boolean;
  checked: boolean;
  setChecked(next: boolean): void;
  save(): Promise<string | null>;
}

export function useContactSaveBack(load: Pick<FlowLoad, 'accountContact'>, answers: FlowAnswers): ContactSaveBack {
  const backend = useFlowBackend();
  const [checked, setChecked] = useState(false);
  const saved = load.accountContact;
  const saveContact = backend.saveContact;
  const offered = !!saveContact && !!saved && headerContactChanged(answers, saved);

  const save = async (): Promise<string | null> => {
    if (!offered || !checked) return null;
    const parsed = accountContactSchema.safeParse(headerContact(answers, saved));
    if (!parsed.success) return `Your contact details are not valid for your account: ${parsed.error.issues[0].message}. ${UNTICK}`;
    return (await saveContact(parsed.data)) ? null : SAVE_FAILED;
  };

  return { offered, checked, setChecked, save };
}
