// Renders the view for the current position: services, add-another-build, or a build sheet page.
import { AddAnotherBuild } from '@/components/flows/AddAnotherBuild';
import type { Confirm } from '@/components/flows/serviceChanges';
import type { SaveDraft } from '@/components/flows/SaveDraftButton';
import { FlowPageView } from '@/components/flows/FlowPageView';
import { FlowServicesView } from '@/components/flows/FlowServicesView';
import { useStepEntry, type FieldFocusRequest } from '@/components/flows/useStepEntry';
import type { FlowPage } from '@/lib/flows/pages';
import type { BuildType, FlowAnswers, FlowPosition } from '@/lib/flows/types';
import type { RuleAction } from '@/lib/forms/ruleTypes';
import type { ReactNode } from 'react';

interface FlowCurrentStepProps {
  formId: string;
  pages: FlowPage[];
  answers: FlowAnswers;
  position: FlowPosition;
  submitting: boolean;
  // True once the current page was left or submit was tried: pages then show their errors.
  submitAttempted: boolean;
  branchingFields?: ReadonlySet<string>;
  onNextBlocked?: () => void;
  confirm: Confirm;
  onChange(next: FlowAnswers): void;
  // Save Draft on the services screen and the pages.
  saveDraft?: SaveDraft;
  // Back on the add-another-build choice only; the outline handles going back elsewhere.
  onBack(): void;
  onNext(): void;
  onAddBuild(type: BuildType): void;
  onSubmit(): void;
  hideSubmit?: boolean;
  onRuleAction?: (action: RuleAction) => void;
  focusField?: FieldFocusRequest | null;
  onFieldFocused?: () => void;
  // Shown on the last page only, above Submit.
  beforeSubmit?: ReactNode;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
}

// Wraps the current view so a change of section scrolls to it and focuses its
// heading, or focuses a specific target field when requested.
export function FlowCurrentStep(props: FlowCurrentStepProps) {
  const container = useStepEntry(props.position.section, props.focusField, props.onFieldFocused);
  return <div ref={container}><CurrentView {...props} /></div>;
}

function CurrentView(props: FlowCurrentStepProps) {
  const { formId, pages, answers, position, submitting, submitAttempted, branchingFields, onNextBlocked, confirm, saveDraft } = props;
  const { onChange, onBack, onNext, onAddBuild, onSubmit, hideSubmit, onRuleAction, beforeSubmit, uploadsDisabled, uploadsDisabledReason } = props;

  if (position.section === 'services') {
    return (
      <FlowServicesView
        answers={answers}
        onChange={onChange}
        confirm={confirm}
        saveDraft={saveDraft}
        onBack={onBack}
        onNext={onNext}
        onNextBlocked={onNextBlocked}
        showErrors={submitAttempted}
      />
    );
  }
  if (position.section === 'addBuild') {
    return <AddAnotherBuild onAdd={onAddBuild} onContinue={onNext} onBack={onBack} />;
  }

  // The runner only holds positions that navOrder lists, so the page is always found.
  const page = pages.find((p) => p.key === position.section) as FlowPage;
  const isLast = page.key === 'ending';
  return (
    <FlowPageView
      key={page.key}
      page={page}
      formId={formId}
      answers={answers}
      onChange={onChange}
      saveDraft={saveDraft}
      onBack={page.key === 'start' ? undefined : onBack}
      onDone={isLast ? onSubmit : onNext}
      onRuleAction={onRuleAction}
      branchingFields={branchingFields}
      onNextBlocked={onNextBlocked}
      beforeNav={isLast ? beforeSubmit : undefined}
      showErrors={submitAttempted}
      isLast={isLast}
      submitting={submitting}
      hideSubmit={hideSubmit}
      uploadsDisabled={uploadsDisabled}
      uploadsDisabledReason={uploadsDisabledReason}
    />
  );
}
