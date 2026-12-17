// Renders one runner page as in the Figma layout: the page title, then one
// card holding every visible step of the page's sections under its own
// heading, fields in two columns. Next moves on with entry errors but blocks
// on unanswered branching questions; Submit checks blocking errors order-wide.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StepFields } from '@/components/forms/StepFields';
import { HelpContent } from '@/components/forms/HelpContent';
import { setSectionData } from '@/lib/flows/answers';
import { blockingPageErrors } from '@/lib/flows/branching';
import type { FlowPage } from '@/lib/flows/pages';
import { pageRuleResults, pageSteps, validatePageEntryErrors, validatePageSteps, type PageErrors, type PageStep } from '@/lib/flows/pageSteps';
import { shouldShowField } from '@/lib/forms/conditionalLogic';
import { hasRuleErrors } from '@/lib/forms/ruleNotices';
import type { RuleAction } from '@/lib/forms/ruleTypes';
import type { FlowAnswers } from '@/lib/flows/types';
import { DESTRUCTIVE_ALERT, FLOW_NAV } from './flowStyles';
import { scrollToFirstInvalid } from './stepEntry';
import { SaveDraftButton, type SaveDraft } from './SaveDraftButton';

interface FlowPageViewProps {
  page: FlowPage;
  formId: string;
  answers: FlowAnswers;
  onChange(next: FlowAnswers): void;
  saveDraft?: SaveDraft;
  onBack?: () => void;
  onDone(): void;
  onRuleAction?: (action: RuleAction) => void;
  // Branching fields in the flow; unanswered visible ones block Next.
  branchingFields?: ReadonlySet<string>;
  // Called when Next is blocked by unanswered branching questions on this page.
  onNextBlocked?: () => void;
  // True once the page was left or submit was tried: the page then shows its field errors.
  showErrors: boolean;
  // Shown above the Save Draft / Next buttons (the last page lists open warnings).
  beforeNav?: ReactNode;
  isLast: boolean;
  submitting: boolean;
  hideSubmit?: boolean;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
}

const NO_ERRORS: Record<string, string> = {};
const NO_BRANCHING: ReadonlySet<string> = new Set();

function withAnswer(answers: FlowAnswers, entry: PageStep, fieldId: string, value: unknown): FlowAnswers {
  const stepId = entry.step.id;
  const data = { ...entry.data, [stepId]: { ...entry.data[stepId], [fieldId]: value } };
  return setSectionData(answers, entry.section.path, data);
}

const hasErrors = (errors: PageErrors): boolean => Object.values(errors).some((fields) => Object.keys(fields).length > 0);

const hasVisibleRequiredField = (steps: PageStep[]): boolean =>
  steps.some((entry) =>
    entry.step.fields.some((field) => field.validation?.required === true && shouldShowField(field, entry.context)),
  );

function mergePageErrors(primary: PageErrors, extra: PageErrors): PageErrors {
  const out: PageErrors = { ...primary };
  for (const [key, fields] of Object.entries(extra)) {
    out[key] = { ...fields, ...out[key] };
  }
  return out;
}

export function FlowPageView({
  page,
  formId,
  answers,
  onChange,
  saveDraft,
  onBack,
  onDone,
  onRuleAction,
  branchingFields = NO_BRANCHING,
  onNextBlocked,
  beforeNav,
  showErrors,
  isLast,
  submitting,
  hideSubmit = false,
  uploadsDisabled,
  uploadsDisabledReason,
}: FlowPageViewProps) {
  const card = useRef<HTMLDivElement>(null);
  const [blockedAttempt, setBlockedAttempt] = useState(0);
  const [submitScrollTick, setSubmitScrollTick] = useState(0);
  const steps = pageSteps(page, answers, formId);
  const ruleResults = pageRuleResults(steps);
  const blocking = blockingPageErrors(steps, branchingFields);
  const entryErrors = validatePageEntryErrors(steps);
  // Value/tool-limit errors show immediately as the user inputs them; blank
  // required fields only show on submit (or for branching questions blocking Next).
  const errors: PageErrors = showErrors
    ? mergePageErrors(validatePageSteps(steps), blocking)
    : blockedAttempt > 0
      ? mergePageErrors(entryErrors, blocking)
      : entryErrors;
  const isBlocked = blockedAttempt > 0 && hasErrors(blocking);
  const showsErrors = isBlocked || (showErrors && (hasErrors(errors) || Object.values(ruleResults).some(hasRuleErrors)));

  useEffect(() => {
    if (showErrors || blockedAttempt > 0) scrollToFirstInvalid(card.current);
  }, [showErrors, blockedAttempt, submitScrollTick, page.key]);

  const handleFieldChange = (entry: PageStep, fieldId: string, value: unknown) => {
    onChange(withAnswer(answers, entry, fieldId, value));
  };

  const handleDone = () => {
    if (!isLast && hasErrors(blocking)) {
      setBlockedAttempt((n) => n + 1);
      onNextBlocked?.();
      return;
    }
    if (isLast && showErrors && hasErrors(errors)) {
      setSubmitScrollTick((n) => n + 1);
    }
    onDone();
  };

  const nextLabel = isLast ? (submitting ? 'Submitting...' : 'Submit') : 'Next';

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-title-3">{page.title}</h2>
      {hasVisibleRequiredField(steps) && (
        <p className="text-xs text-muted-foreground">
          <span aria-hidden="true" className="font-semibold text-destructive">*</span>{' '}
          Required for final build. You can still submit for a quote if some details are not finalized yet; only branching questions are required to continue.
        </p>
      )}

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
          <AlertDescription>
            {isBlocked
              ? 'Answer the required branching questions on this page to continue.'
              : 'Some fields on this page need attention.'}
          </AlertDescription>
        </Alert>
      )}

      {beforeNav}

      <div className={FLOW_NAV}>
        <div className="flex items-center gap-2">
          {onBack && (
            <Button type="button" variant="outline" onClick={onBack} disabled={submitting}>
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
          )}
          {saveDraft && <SaveDraftButton saveDraft={saveDraft} />}
        </div>
        {(!isLast || !hideSubmit) && (
          <Button onClick={handleDone} disabled={submitting}>
            {nextLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
