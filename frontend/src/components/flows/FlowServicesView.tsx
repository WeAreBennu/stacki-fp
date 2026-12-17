// Services screen of the runner: its own Next (blocked by services errors) and Save Draft.
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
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
  saveDraft?: SaveDraft;
  onBack?: () => void;
  onNext(): void;
  onNextBlocked?: () => void;
  showErrors?: boolean;
}

export function FlowServicesView({
  answers, onChange, confirm, saveDraft, onBack, onNext, onNextBlocked, showErrors = false,
}: FlowServicesViewProps) {
  const [tried, setTried] = useState(false);
  const found = servicesErrors(answers);
  const next = () => {
    setTried(true);
    if (Object.keys(found).length === 0) onNext();
    else onNextBlocked?.();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-border bg-card p-6">
        <ServicesStep
          answers={answers}
          errors={tried || showErrors ? found : {}}
          onChange={onChange}
          confirm={confirm}
        />
      </div>
      <div className={FLOW_NAV}>
        <div className="flex items-center gap-2">
          {onBack && (
            <Button type="button" variant="outline" onClick={onBack}>
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
          )}
          {saveDraft && <SaveDraftButton saveDraft={saveDraft} />}
        </div>
        <Button onClick={next}>Next</Button>
      </div>
    </div>
  );
}
