// Renders one runner page as in the Figma layout: the page title, then one
// card holding every visible step of the page's sections under its own
// heading, fields in two columns. Next always moves on; Submit checks the order.

import { useEffect, useRef, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StepFields } from '@/components/forms/StepFields';
import { HelpContent } from '@/components/forms/HelpContent';
import { setSectionData } from '@/lib/flows/answers';
import type { FlowPage } from '@/lib/flows/pages';
import { pageRuleResults, pageSteps, validatePageSteps, type PageErrors, type PageStep } from '@/lib/flows/pageSteps';
import { hasRuleErrors } from '@/lib/forms/ruleNotices';
import type { RuleAction } from '@/lib/forms/ruleTypes';
import type { FlowAnswers } from '@/lib/flows/types';
import { DESTRUCTIVE_ALERT, FLOW_NAV } from './flowStyles';
import { SaveDraftButton, type SaveDraft } from './SaveDraftButton';

interface FlowPageViewProps {
  page: FlowPage;
  formId: string;
  answers: FlowAnswers;
  onChange(next: FlowAnswers): void;
  saveDraft: SaveDraft;
  onDone(): void;
  onRuleAction?: (action: RuleAction) => void;
  // True once a submit was tried: the page then shows its field errors.
  showErrors: boolean;
  // Shown above the Save Draft / Next buttons (the last page lists open warnings).
  beforeNav?: ReactNode;
  isLast: boolean;
  submitting: boolean;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
}

const NO_ERRORS: Record<string, string> = {};

function withAnswer(answers: FlowAnswers, entry: PageStep, fieldId: string, value: unknown): FlowAnswers {
  const stepId = entry.step.id;
  const data = { ...entry.data, [stepId]: { ...entry.data[stepId], [fieldId]: value } };
  return setSectionData(answers, entry.section.path, data);
}

// Brings the first invalid field into view when a page opens after a failed submit.
function scrollToFirstInvalid(container: HTMLElement | null): void {
  const invalid = container?.querySelector<HTMLElement>('[aria-invalid="true"]');
  invalid?.scrollIntoView?.({ block: 'center' });
  invalid?.focus();
}

const hasErrors = (errors: PageErrors): boolean => Object.values(errors).some((fields) => Object.keys(fields).length > 0);

export function FlowPageView({
  page,
  formId,
  answers,
  onChange,
  saveDraft,
  onDone,
  onRuleAction,
  beforeNav,
  showErrors,
  isLast,
  submitting,
  uploadsDisabled,
  uploadsDisabledReason,
}: FlowPageViewProps) {
  const card = useRef<HTMLDivElement>(null);
  const steps = pageSteps(page, answers, formId);
  const ruleResults = pageRuleResults(steps);
  // Next never blocks: the client can move through the sheet freely. Field
  // errors show once a submit has been tried; rule messages always show.
  const errors: PageErrors = showErrors ? validatePageSteps(steps) : {};
  const showsErrors = showErrors && (hasErrors(errors) || Object.values(ruleResults).some(hasRuleErrors));

  useEffect(() => {
    if (showErrors) scrollToFirstInvalid(card.current);
  }, [showErrors, page.key]);

  const handleFieldChange = (entry: PageStep, fieldId: string, value: unknown) => {
    onChange(withAnswer(answers, entry, fieldId, value));
  };

  const nextLabel = isLast ? (submitting ? 'Submitting...' : 'Submit') : 'Next';

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-title-3">{page.title}</h2>

      {steps.length > 0 ? (
        <Card ref={card} className="rounded-lg border-border shadow-none">
          <CardContent className="flex flex-col gap-10 pt-6">
            {steps.map((entry) => (
              <section key={entry.key} aria-labelledby={`${entry.key}-title`} className="flex flex-col gap-4">
                <div>
                  <h3 id={`${entry.key}-title`} className="text-title-4">{entry.step.title}</h3>
                  {entry.step.description && (
                    <p className="text-sm text-muted-foreground">{entry.step.description}</p>
                  )}
                  {entry.step.help && <HelpContent help={entry.step.help} className="mt-2" />}
                </div>
                <StepFields
                  step={entry.step}
                  stepData={entry.data[entry.step.id] ?? {}}
                  errors={errors[entry.key] ?? NO_ERRORS}
                  onFieldChange={(fieldId, value) => handleFieldChange(entry, fieldId, value)}
                  context={entry.context}
                  layout="columns"
                  ruleResults={ruleResults[entry.key]}
                  onRuleAction={onRuleAction}
                  uploadsDisabled={uploadsDisabled}
                  uploadsDisabledReason={uploadsDisabledReason}
                />
              </section>
            ))}
          </CardContent>
        </Card>
      ) : (
        <p className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">Nothing to fill in here.</p>
      )}

      {showsErrors && (
        <Alert variant="destructive" className={DESTRUCTIVE_ALERT}>
          <CircleAlert aria-hidden="true" />
          <AlertDescription>Some fields on this page need attention.</AlertDescription>
        </Alert>
      )}

      {beforeNav}

      <div className={FLOW_NAV}>
        <SaveDraftButton saveDraft={saveDraft} />
        <Button onClick={onDone} disabled={submitting}>
          {nextLabel}
        </Button>
      </div>
    </div>
  );
}
