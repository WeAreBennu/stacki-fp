// Services screen of the runner: its own Next (blocked by services errors) and Save Draft.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ServicesStep } from '@/components/flows/ServicesStep';
import type { Confirm } from '@/components/flows/serviceChanges';
import type { FlowAnswers } from '@/lib/flows/types';
import { servicesErrors } from '@/lib/flows/validateSection';
import { FLOW_NAV } from './flowStyles';
import { SaveDraftButton, type SaveDraft } from './SaveDraftButton';

interface FlowServicesViewProps {
  answers: FlowAnswers;
  onChange(next: FlowAnswers): void;
  confirm: Confirm;
  saveDraft: SaveDraft;
  onNext(): void;
}

export function FlowServicesView({ answers, onChange, confirm, saveDraft, onNext }: FlowServicesViewProps) {
  const [tried, setTried] = useState(false);
  const found = servicesErrors(answers);
  const next = () => {
    setTried(true);
    if (Object.keys(found).length === 0) onNext();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-border bg-card p-6">
        <ServicesStep
          answers={answers}
          errors={tried ? found : {}}
          onChange={onChange}
          confirm={confirm}
        />
      </div>
      <div className={FLOW_NAV}>
        <SaveDraftButton saveDraft={saveDraft} />
        <Button onClick={next}>Next</Button>
      </div>
    </div>
  );
}
