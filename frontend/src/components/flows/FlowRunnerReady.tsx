// The loaded build sheet: draft state, section routing, outline and submit.
import { useEffect, useMemo, useRef } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FlowCurrentStep } from '@/components/flows/FlowCurrentStep';
import { FlowOutline, type OutlineItem } from '@/components/flows/FlowOutline';
import type { FlowLoad } from '@/components/flows/useFlowLoad';
import { useConfirm } from '@/components/flows/useConfirm';
import { useFlowDraft } from '@/components/flows/useFlowDraft';
import { useFlowNavigation } from '@/components/flows/useFlowNavigation';
import { useFlowSubmit, type SubmitNotice } from '@/components/flows/useFlowSubmit';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { navOrder, resumePosition } from '@/lib/flows/navigation';
import { canJump, sectionStatus } from '@/lib/flows/sectionStatus';
import { resolveFlow } from '@/lib/flows/resolveFlow';

const NOTICE_CLASSES: Record<SubmitNotice['tone'], { box: string; text: string }> = {
  success: { box: 'bg-green-50 border-green-200', text: 'text-green-900' },
  error: { box: 'bg-red-50 border-red-200', text: 'text-red-900' },
};

interface FlowRunnerReadyProps {
  load: FlowLoad;
}

export function FlowRunnerReady({ load }: FlowRunnerReadyProps) {
  const { answers, setAnswers, position, setPosition, error, saveNow } = useFlowDraft(load);
  const { confirm, dialog } = useConfirm();
  const sections = useMemo(
    () => resolveFlow(BUILD_SHEET_FLOW, load.modules, answers),
    [load.modules, answers],
  );
  const order = navOrder(sections, answers);
  const inOrder = order.includes(position.section);
  const effective = inOrder ? position : resumePosition(sections, answers, null);
  const started = useRef(false);

  // A removed build can leave the position unreachable; move to a section that is visible.
  useEffect(() => {
    if (!inOrder) setPosition(resumePosition(sections, answers, null));
  }, [inOrder, sections, answers, setPosition]);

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
    sections,
    order,
    current: effective.section,
    setPosition,
  });
  const submit = useFlowSubmit({ load, answers, order, setPosition });
  const items: OutlineItem[] = sections.map((s) => ({
    path: s.path,
    title: s.title,
    group: s.build?.name,
    status: sectionStatus(s, answers, submit.submitAttempted),
  }));
  const notice = submit.notice;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 space-y-6">
      <h1 className="text-2xl font-bold">{load.name}</h1>
      {/* ITAR-controlled data is out of scope for the portal (no encryption,
          no export controls), so it is sent to QP some other way. */}
      <aside aria-label="ITAR-controlled data" className="rounded-md border border-border bg-card p-3 text-sm">
        <strong>Do not enter ITAR-controlled data in this form.</strong> If any of it is ITAR
        controlled, send it to QP separately, outside this portal.
      </aside>
      {error && (
        <Alert className="bg-red-50 border-red-200">
          <AlertDescription className="text-red-900">{error}</AlertDescription>
        </Alert>
      )}
      <div className="md:grid md:grid-cols-[14rem_1fr] md:gap-6">
        <FlowOutline
          items={items}
          current={effective.section}
          canJump={canJump(sections, answers)}
          onJump={nav.jump}
        />
        <div className="min-w-0">
          <FlowCurrentStep
            formId={load.formId}
            sections={sections}
            answers={answers}
            position={effective}
            isFirst={order.indexOf(effective.section) === 0}
            submitting={submit.submitting}
            confirm={confirm}
            onChange={setAnswers}
            onStepChange={(step) => setPosition({ section: effective.section, step })}
            onBack={nav.goBack}
            onNext={nav.goNext}
            onAddBuild={nav.addAndOpen}
            onSubmit={() => void submit.submit()}
          />
        </div>
      </div>
      {notice && (
        <Alert className={NOTICE_CLASSES[notice.tone].box}>
          <AlertDescription className={NOTICE_CLASSES[notice.tone].text}>{notice.text}</AlertDescription>
        </Alert>
      )}
      {dialog}
    </div>
  );
}
