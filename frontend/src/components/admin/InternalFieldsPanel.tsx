// Staff editor for a build sheet's internal (QP only) fields (#121). Clients
// never see these. Each save needs a reason and is audited; a save based on
// an old version is refused and offers the current values instead.
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { eyebrow } from '@/components/ui/traveler';
import { FieldRenderer } from '@/components/forms/FieldRenderer';
import type { InternalDetail } from '@/lib/submissions/internalDetail';
import { alertDestructive } from './adminStyles';
import { useInternalFields } from './useInternalFields';

interface InternalFieldsPanelProps {
  submissionId: string;
  internal: InternalDetail;
}

export function InternalFieldsPanel({ submissionId, internal }: InternalFieldsPanelProps) {
  const { state, setReason, setValue, save, loadCurrent } = useInternalFields(submissionId, internal);
  if (internal.sections.length === 0) return null;
  const reasonId = `${submissionId}-internal-reason`;

  return (
    <section aria-labelledby="internal-fields-heading" className="space-y-4 rounded-md border border-border p-4">
      <div>
        <h3 id="internal-fields-heading" className={eyebrow}>Internal fields (QP only)</h3>
        <p className="text-xs text-muted-foreground">The client never sees these fields. Version {state.version}.</p>
      </div>

      {internal.sections.map((section) => (
        <div key={section.path} className="space-y-3">
          <h4 className="text-sm font-semibold">{section.group ? `${section.group}: ${section.title}` : section.title}</h4>
          {section.steps.flatMap((step) =>
            step.fields.map((field) => (
              <FieldRenderer
                key={`${step.id}.${field.id}`}
                field={{ ...field, id: `${section.path}-${step.id}-${field.id}`.replace(/[^\w-]/g, '_') }}
                value={state.data[section.path]?.[step.id]?.[field.id]}
                onChange={(value) => setValue(section.path, step.id, field.id, value)}
                context={{ formData: state.data[section.path] ?? {}, currentStep: 0 }}
              />
            )),
          )}
        </div>
      ))}

      <div className="space-y-1">
        <Label htmlFor={reasonId} className="text-sm">Reason for this change</Label>
        <Textarea id={reasonId} value={state.reason} onChange={(e) => setReason(e.target.value)} rows={2} />
      </div>

      {state.error && (
        <div role="alert" className={alertDestructive}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{state.error}</span>
          {state.conflict && (
            <Button size="sm" variant="outline" onClick={loadCurrent}>Load their values</Button>
          )}
        </div>
      )}
      <p role="status" className="text-xs">{state.status}</p>

      <Button onClick={save} disabled={state.saving}>
        {state.saving ? 'Saving...' : 'Save internal fields'}
      </Button>
    </section>
  );
}
