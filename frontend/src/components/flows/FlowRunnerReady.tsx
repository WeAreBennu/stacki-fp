// The loaded build sheet: draft state, page routing, outline and submit.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FlowCurrentStep } from '@/components/flows/FlowCurrentStep';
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
  const section = sections.find((s) => s.path === path) as Section;
  return section.build ? `${section.build.name}, ${section.title}` : section.title;
}

// One outline entry per page, under its Start / Services / Finish heading.
function outlineItems(
  pages: FlowPage[],
  answers: FlowAnswers,
  submitAttempted: boolean,
  blocked: ReadonlySet<PositionSection>,
  branching: ReadonlySet<string>,
): OutlineItem[] {
  return pages.map((page) => {
    const show = submitAttempted || blocked.has(page.key);
    return {
      path: page.key,
      title: page.title,
      group: PAGE_GROUP_LABELS[page.group],
      status: pageStatus(page.sections.map((s) => sectionStatus(s, answers, show, branching))),
    };
  });
}

export interface FlowSaveBarContext {
  submitting: boolean;
  submit(): void;
}

interface FlowRunnerReadyProps {
  load: FlowLoad;
  onSubmitted(): void;
  // Called once Save Draft has stored the draft: the page then leaves the runner.
  onDraftSaved(): void;
  // When true, skips draft autosave and hides Save Draft (used when staff edit a submission).
  disableDrafts?: boolean;
  eyebrowText?: string;
  headerAction?: ReactNode;
  beforeGrid?: ReactNode;
  renderSaveBar?: (context: FlowSaveBarContext) => ReactNode;
}

export function FlowRunnerReady({
  load,
  onSubmitted,
  onDraftSaved,
  disableDrafts = false,
  eyebrowText = 'Build sheet',
  headerAction,
  beforeGrid,
  renderSaveBar,
}: FlowRunnerReadyProps) {
  const { answers, setAnswers, position, setPosition, lastSavedAt, error, saveNow } = useFlowDraft(
    load,
    disableDrafts ? 0 : 30000,
  );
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
  const warnings = useMemo(
    () => validateFlowSubmission(BUILD_SHEET_FLOW, load.modules, answers).warnings,
    [load.modules, answers],
  );
  const order = navOrder(sections, answers);
  const effective = effectivePosition(sections, answers, position);
  const started = useRef(false);

  const markBlocked = (section: PositionSection) => {
    setBlockedPages((prev) => new Set(prev).add(section));
  };

  // Save the draft when the section changes, but not on the first render.
  useEffect(() => {
    if (disableDrafts) return;
    if (!started.current) {
      started.current = true;
      return;
    }
    void saveNow();
  }, [position.section, disableDrafts]);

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
  const items = outlineItems(pages, answers, submit.submitAttempted, blockedPages, branching);
  const [focusField, setFocusField] = useState<FieldFocusRequest | null>(null);
  const focusNonce = useRef(0);
  const onRuleAction = async (action: RuleAction) => {
    const outcome = await applyRuleAction(action, answers, confirm);
    if (outcome.answers !== answers) setAnswers(outcome.answers);
    if (outcome.jumpField) {
      focusNonce.current += 1;
      setFocusField({ id: outcome.jumpField, nonce: focusNonce.current });
    }
    nav.jump(outcome.jumpTo);
  };
  const notice = submit.notice;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>{eyebrowText}</p>
          <h1 className={pageTitle}>{load.name}</h1>
        </div>
        {headerAction ?? (lastSavedAt && (
          <p className="font-mono text-xs text-muted-foreground">{`Draft saved ${savedTime(lastSavedAt)}`}</p>
        ))}
      </header>
      {beforeGrid}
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
            submitting={submit.submitting}
            submitAttempted={submit.submitAttempted}
            branchingFields={branching}
            onNextBlocked={() => markBlocked(effective.section)}
            confirm={confirm}
            onChange={itar.onAnswersChange}
            saveDraft={disableDrafts ? undefined : saveDraft}
            onBack={nav.goBack}
            onNext={nav.goNext}
            onAddBuild={nav.addAndOpen}
            onSubmit={() => void submit.submit()}
            hideSubmit={Boolean(renderSaveBar)}
            onRuleAction={(action) => void onRuleAction(action)}
            focusField={focusField}
            onFieldFocused={() => setFocusField(null)}
            uploadsDisabled={itar.acknowledged}
            uploadsDisabledReason={ITAR_UPLOADS_DISABLED_MESSAGE}
            beforeSubmit={
              <>
                <SubmitWarnings warnings={warnings} titleOf={(path) => sectionTitle(sections, path)} />
                <SaveContactChoice choice={contact} />
              </>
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
      {renderSaveBar?.({ submitting: submit.submitting, submit: () => void submit.submit() })}
      {dialog}
      {itar.dialog}
    </div>
  );
}
