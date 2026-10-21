// Services screen of the runner: its own Next (blocked by services errors) and Back.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ServicesStep } from '@/components/flows/ServicesStep';
import type { Confirm } from '@/components/flows/serviceChanges';
import type { FlowAnswers } from '@/lib/flows/types';
import { servicesErrors } from '@/lib/flows/validateSection';

interface FlowServicesViewProps {
  answers: FlowAnswers;
  onChange(next: FlowAnswers): void;
  confirm: Confirm;
  onBack(): void;
  onNext(): void;
}

export function FlowServicesView({ answers, onChange, confirm, onBack, onNext }: FlowServicesViewProps) {
  const [tried, setTried] = useState(false);
  const found = servicesErrors(answers);
  const next = () => {
    setTried(true);
    if (Object.keys(found).length === 0) onNext();
  };

  return (
    <div className="space-y-6">
      <ServicesStep
        answers={answers}
        errors={tried ? found : {}}
        onChange={onChange}
        confirm={confirm}
      />
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={next}>Next</Button>
      </div>
    </div>
  );
}
