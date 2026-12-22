// The loaded build sheet: draft state, page routing, outline and submit.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FlowCurrentStep } from '@/components/flows/FlowCurrentStep';
import { FlowReviewView } from '@/components/flows/FlowReviewView';
import type { FieldFocusRequest } from '@/components/flows/useStepEntry';
import { FlowOutline, type OutlineItem } from '@/components/flows/FlowOutline';
import type { FlowLoad } from '@/components/flows/useFlowLoad';
import { useConfirm } from '@/components/flows/useConfirm';
import { useFlowDraft } from '@/components/flows/useFlowDraft';
import { useFlowNavigation } from '@/components/flows/useFlowNavigation';
import { useFlowSubmit, type SubmitNotice } from '@/components/flows/useFlowSubmit';
import { useItarAcknowledgement } from '@/components/flows/useItarAcknowledgement';
import { useSaveDraft } from '@/components/flows/useSaveDraft';
import { branchingFieldsOf } from '@/lib/flows/branching';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { ITAR_UPLOADS_DISABLED_MESSAGE } from '@/lib/flows/itar';
import { effectivePosition, navOrder } from '@/lib/flows/navigation';
import { canJump, sectionStatus } from '@/lib/flows/sectionStatus';
import { groupPages, PAGE_GROUP_LABELS, pageStatus, type FlowPage } from '@/lib/flows/pages';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type { FlowAnswers, PositionSection } from '@/lib/flows/types';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { DESTRUCTIVE_ALERT } from './flowStyles';
import { applyRuleAction } from './ruleActions';
import { SubmitWarnings } from './SubmitWarnings';
import { SaveContactChoice } from './SaveContactChoice';
import { useContactSaveBack } from './useContactSaveBack';
import { buildReviewErrors } from '@/lib/flows/reviewErrors';
import { buildReviewModel, sectionDisplayTitle } from '@/lib/flows/reviewView';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import type { Section, SectionPath } from '@/lib/flows/types';
import type { RuleAction } from '@/lib/forms/ruleTypes';

const NOTICE_CLASSES: Record<SubmitNotice['tone'], string> = {
  error: DESTRUCTIVE_ALERT,
};

// The autosave time as ISO-style HH:MM in local time.
function savedTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "Build A, Package" for a build section, the section title otherwise.
function sectionTitle(sections: readonly Section[], path: SectionPath): string {
  // Warnings only come from resolved sections, so the section is always found.
  return sectionDisplayTitle(sections.find((s) => s.path === path) as Section);
}

// One outline entry per page under Start / Services / Finish, ending with Review.
function outlineItems(
  pages: FlowPage[],
  answers: FlowAnswers,
  submitAttempted: boolean,
  blocked: ReadonlySet<PositionSection>,
  branching: ReadonlySet<string>,
  current: PositionSection,
  hasBlocking: boolean,
): OutlineItem[] {
  const items: OutlineItem[] = pages.map((page) => {
    const show = submitAttempted || blocked.has(page.key);
    return {
      path: page.key,
      title: page.title,
      group: PAGE_GROUP_LABELS[page.group],
      status: pageStatus(page.sections.map((s) => sectionStatus(s, answers, show, branching))),
    };
  });
  items.push({
    path: 'review',
    title: 'Review and submit',
    group: PAGE_GROUP_LABELS.finish,
    status: (submitAttempted || current === 'review') && hasBlocking ? 'needs_attention' : 'not_started',
  });
  return items;
}

interface FlowRunnerReadyProps {
  load: FlowLoad;
  onSubmitted(): void;
  // Called once Save Draft has stored the draft: the page then leaves the runner.
  onDraftSaved(): void;
}

export function FlowRunnerReady({ load, onSubmitted, onDraftSaved }: FlowRunnerReadyProps) {
  const { answers, setAnswers, position, setPosition, lastSavedAt, error, saveNow } = useFlowDraft(load);
  const [blockedPages, setBlockedPages] = useState<Set<PositionSection>>(() => new Set());
  const { confirm, dialog } = useConfirm();
  const itar = useItarAcknowledgement(load.answers, answers, setAnswers);
  const { saveDraft, errorRef } = useSaveDraft(saveNow, onDraftSaved);
  const branching = useMemo(() => branchingFieldsOf(BUILD_SHEET_FLOW, load.modules), [load.modules]);
  const sections = useMemo(
    () => resolveFlow(BUILD_SHEET_FLOW, load.modules, answers),
    [load.modules, answers],
  );
  const pages = useMemo(() => groupPages(sections), [sections]);
  const validation = useMemo(
    () => validateFlowSubmission(BUILD_SHEET_FLOW, load.modules, answers),
    [load.modules, answers],
  );
  const warnings = validation.warnings;
  const order = navOrder(sections, answers);
  const effective = effectivePosition(sections, answers, position);
  const started = useRef(false);

  const markBlocked = (section: PositionSection) => {
    setBlockedPages((prev) => new Set(prev).add(section));
  };

  // Save the draft when the section changes, but not on the first render.
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      return;
    }
    void saveNow();
  }, [position.section]);

  const nav = useFlowNavigation({
    modules: load.modules,
    answers,
    setAnswers,
    order,
    current: effective.section,
    setPosition,
  });
  const contact = useContactSaveBack(load, answers);
  const submit = useFlowSubmit({ load, answers, pages, setPosition, onSubmitted, beforeSend: contact.save });
  const items = outlineItems(pages, answers, submit.submitAttempted, blockedPages, branching, effective.section, !validation.valid);
  const [focusField, setFocusField] = useState<FieldFocusRequest | null>(null);
  const focusNonce = useRef(0);
  const jumpTo = (path: SectionPath, fieldId?: string) => {
    if (fieldId) {
      focusNonce.current += 1;
      setFocusField({ id: fieldId, nonce: focusNonce.current });
    }
    nav.jump(path);
  };
  const onRuleAction = async (action: RuleAction) => {
    const outcome = await applyRuleAction(action, answers, confirm);
    if (outcome.answers !== answers) setAnswers(outcome.answers);
    jumpTo(outcome.jumpTo, outcome.jumpField);
  };
  const reviewData = useMemo(() => {
    if (effective.section !== 'review') return null;
    return {
      model: buildReviewModel(sections, pages, answers),
      errors: buildReviewErrors(sections, pages, answers, load.formId, validation.blockingErrors),
    };
  }, [effective.section, sections, pages, answers, load.formId, validation.blockingErrors]);
  const notice = submit.notice;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Build sheet</p>
          <h1 className={pageTitle}>{load.name}</h1>
        </div>
        {lastSavedAt && (
          <p className="font-mono text-xs text-muted-foreground">{`Draft saved ${savedTime(lastSavedAt)}`}</p>
        )}
      </header>
      {/* ITAR-controlled data is out of scope for the portal (no encryption,
          no export controls), so it is sent to QP some other way. Shown only
          once the customer has acknowledged ITAR on this build sheet. */}
      {itar.acknowledged && (
        <aside
          aria-label="ITAR-controlled data"
          className="flex items-stretch overflow-hidden rounded-md border border-border bg-card text-sm"
        >
          <div className="grid place-items-center bg-highlight px-3 text-highlight-foreground">
            <TriangleAlert aria-hidden="true" className="size-5" />
          </div>
          <p className="flex-1 px-4 py-3">
            <strong className="font-semibold">Do not enter ITAR-controlled data in this form.</strong> If any of it is
            ITAR controlled, send it to QP separately, outside this portal.
          </p>
        </aside>
      )}
      {error && (
        <Alert ref={errorRef} tabIndex={-1} variant="destructive" className={DESTRUCTIVE_ALERT}>
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[14rem_1fr]">
        <FlowOutline
          items={items}
          current={effective.section}
          canJump={canJump(sections, answers)}
          onJump={nav.jump}
        />
        <div className="min-w-0">
          <FlowCurrentStep
            formId={load.formId}
            pages={pages}
            answers={answers}
            position={effective}
            submitAttempted={submit.submitAttempted}
            branchingFields={branching}
            onNextBlocked={() => markBlocked(effective.section)}
            confirm={confirm}
            onChange={itar.onAnswersChange}
            saveDraft={saveDraft}
            onBack={nav.goBack}
            onNext={nav.goNext}
            onAddBuild={nav.addAnother}
            onRuleAction={(action) => void onRuleAction(action)}
            focusField={focusField}
            onFieldFocused={() => setFocusField(null)}
            uploadsDisabled={itar.acknowledged}
            uploadsDisabledReason={ITAR_UPLOADS_DISABLED_MESSAGE}
            review={
              reviewData && (
                <FlowReviewView
                  model={reviewData.model}
                  errors={reviewData.errors}
                  saveDraft={saveDraft}
                  submitting={submit.submitting}
                  onBack={nav.goBack}
                  onEdit={jumpTo}
                  onSubmit={() => void submit.submit()}
                  beforeSubmit={
                    <>
                      <SubmitWarnings warnings={warnings} titleOf={(path) => sectionTitle(sections, path)} />
                      <SaveContactChoice choice={contact} />
                    </>
                  }
                />
              )
            }
          />
        </div>
      </div>
      {notice && (
        <Alert variant="destructive" className={NOTICE_CLASSES[notice.tone]}>
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{notice.text}</AlertDescription>
        </Alert>
      )}
      {dialog}
      {itar.dialog}
    </div>
  );
}
