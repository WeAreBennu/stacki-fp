// Renders the view for the current position: services, add-another-build, or a build sheet section.
import { AddAnotherBuild } from '@/components/flows/AddAnotherBuild';
import type { Confirm } from '@/components/flows/serviceChanges';
import { FlowSection } from '@/components/flows/FlowSection';
import { FlowServicesView } from '@/components/flows/FlowServicesView';
import { sectionData, setSectionData } from '@/lib/flows/answers';
import type { BuildType, FlowAnswers, FlowPosition, Section } from '@/lib/flows/types';

interface FlowCurrentStepProps {
  formId: string;
  sections: Section[];
  answers: FlowAnswers;
  position: FlowPosition;
  isFirst: boolean;
  submitting: boolean;
  confirm: Confirm;
  onChange(next: FlowAnswers): void;
  onStepChange(step: number): void;
  onBack(): void;
  onNext(): void;
  onAddBuild(type: BuildType): void;
  onSubmit(): void;
}

export function FlowCurrentStep(props: FlowCurrentStepProps) {
  const { formId, sections, answers, position, isFirst, submitting, confirm } = props;
  const { onChange, onStepChange, onBack, onNext, onAddBuild, onSubmit } = props;

  if (position.section === 'services') {
    return (
      <FlowServicesView answers={answers} onChange={onChange} confirm={confirm} onBack={onBack} onNext={onNext} />
    );
  }
  if (position.section === 'addBuild') {
    return <AddAnotherBuild onAdd={onAddBuild} onContinue={onNext} onBack={onBack} />;
  }

  // The runner only holds positions that resolveFlow lists, so the section is always found.
  const section = sections.find((s) => s.path === position.section) as Section;
  const isLast = section.path === 'ending';
  return (
    <FlowSection
      key={section.path}
      section={section}
      formId={formId}
      data={sectionData(answers, section.path)}
      step={position.step}
      onChange={(data) => onChange(setSectionData(answers, section.path, data))}
      onStepChange={onStepChange}
      onBack={onBack}
      onDone={isLast ? onSubmit : onNext}
      isFirst={isFirst}
      isLast={isLast}
      submitting={submitting}
    />
  );
}
