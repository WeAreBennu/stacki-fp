// Every client answer of a flow (build sheet) submission editable (#251),
// through the same StepFields the client-facing wizard uses. Sections are
// worked out from the answers on screen, so an edit that opens or closes a
// section shows at once. The services section (build types, die arrival) is a
// structural choice and stays read-only.

import { eyebrow } from '@/components/ui/traveler';
import { FieldError } from '@/components/forms/FieldError';
import { StepFields } from '@/components/forms/StepFields';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { pageSteps, type PageStep } from '@/lib/flows/pageSteps';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { setSectionData } from '@/lib/flows/answers';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';
import { sectionErrors, stepErrors, unplacedErrors, type FormDataErrors } from '@/lib/submissions/formDataErrors';
import type { SubmissionWithUser } from '@/lib/submissions/types';
import { FlowSubmissionData } from './FlowSubmissionData';
import { ReviewFlag, RuleWarningsList } from './RuleWarningsList';

const NO_ERRORS: FormDataErrors = {};

interface SubmissionFlowFormDataEditorProps {
  submission: SubmissionWithUser;
  // The modules as the client was asked them (staffEditModules).
  modules: ModuleSchemas;
  errors?: FormDataErrors;
  onAnswersChange: (next: FlowAnswers) => void;
}

function withAnswer(answers: FlowAnswers, entry: PageStep, fieldId: string, value: unknown): FlowAnswers {
  const stepId = entry.step.id;
  const data = { ...entry.data, [stepId]: { ...entry.data[stepId], [fieldId]: value } };
  return setSectionData(answers, entry.section.path, data);
}

// Builds share modules, so a field id alone repeats on the page.
const inputPrefix = (entry: PageStep) => entry.key.replace(/[^\w-]/g, '_');

export function SubmissionFlowFormDataEditor({
  submission,
  modules,
  errors = NO_ERRORS,
  onAnswersChange,
}: SubmissionFlowFormDataEditorProps) {
  const answers = submission.form_data as FlowAnswers;
  const warnings = submission.rule_warnings ?? [];
  const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers).filter((section) => section.steps.length > 0);
  const unplaced = unplacedErrors(errors, new Set(sections.map((section) => section.path)));
  const services = (submission.flow_sections ?? []).filter((section) => section.path === 'services');

  return (
    <div className="space-y-6">
      <ReviewFlag warnings={warnings} />
      {unplaced.map((message) => (
        <FieldError key={message}>{message}</FieldError>
      ))}
      <FlowSubmissionData sections={services} />
      {sections.map((section, index) => (
        <div key={section.path} className="space-y-4">
          {section.build && section.build.id !== sections[index - 1]?.build?.id && (
            <h3 className="text-base font-semibold">{section.build.name}</h3>
          )}
          <h4 className="text-sm font-semibold">{section.title}</h4>
          <RuleWarningsList warnings={warnings.filter((warning) => warning.section === section.path)} />
          {/* Uploads are stored per submission, so one client's file never replaces another's. */}
          {pageSteps({ sections: [section] }, answers, submission.id).map((entry) => (
            <div key={entry.key} className="space-y-2">
              <p className={eyebrow}>{entry.step.title}</p>
              <StepFields
                step={entry.step}
                stepData={entry.data[entry.step.id] ?? {}}
                errors={stepErrors(sectionErrors(errors, section.path), entry.step.id)}
                onFieldChange={(fieldId, value) => onAnswersChange(withAnswer(answers, entry, fieldId, value))}
                context={entry.context}
                layout="stack"
                idPrefix={inputPrefix(entry)}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
