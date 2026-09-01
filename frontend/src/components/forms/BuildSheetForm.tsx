import { useForm } from '@tanstack/react-form';
import { zodValidator } from '@tanstack/zod-form-adapter';
import { useState } from 'react';
import {
  assemblyConfigSchema,
  materialSpecsSchema,
  assemblyDetailsSchema,
  testingQualitySchema,
  shippingNotesSchema,
  type BuildSheetFormData,
} from '@/lib/validation/buildsheet-schema';
import { TooltipProvider, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { FormSelect } from './FormSelect';
import { FormInput } from './FormInput';
import { FormRadioGroup } from './FormRadioGroup';
import { FormCheckbox } from './FormCheckbox';
import { Textarea } from '@/components/ui/textarea';

const STEPS = [
  { id: 1, title: 'Assembly Configuration', schema: assemblyConfigSchema },
  { id: 2, title: 'Material Specifications', schema: materialSpecsSchema },
  { id: 3, title: 'Assembly Details', schema: assemblyDetailsSchema },
  { id: 4, title: 'Testing & Quality', schema: testingQualitySchema },
  { id: 5, title: 'Shipping & Notes', schema: shippingNotesSchema },
];

export function BuildSheetForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Partial<BuildSheetFormData>>({});
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const form = useForm({
    defaultValues: {
      step1: {
        assemblyType: undefined,
        waferType: undefined,
        quantity: 1,
        priority: 'standard' as const,
      },
      step2: {
        substrateThickness: 0.5,
        surfaceFinish: 'polished' as const,
        coatingRequired: false,
      },
      step3: {
        bondingMethod: 'wire-bond' as const,
        leadFrame: 'copper' as const,
        platingFinish: 'gold' as const,
      },
      step4: {
        electricalTest: false,
        thermalTest: false,
        visualInspection: true,
        xrayInspection: false,
        qualityLevel: 'standard' as const,
        documentation: [],
      },
      step5: {
        shippingMethod: 'standard' as const,
        packagingType: 'tray' as const,
        poNumber: '',
        requestedDeliveryDate: '',
      },
    },
    validatorAdapter: zodValidator(),
    onSubmit: async ({ value }) => {
      console.log('Form submitted:', value);
      // TODO: Send to API
      alert('Build sheet submitted successfully!');
    },
  });

  const validateCurrentStep = async () => {
    // Get all fields for the current step
    const stepKey = `step${currentStep}` as keyof typeof form.state.values;
    const stepFields = form.state.values[stepKey];
    
    // Trigger validation for current step fields
    let hasErrors = false;
    const errors: string[] = [];
    const errorMessages: string[] = [];
    
    // Validate all fields in current step
    await form.validateAllFields('change');
    
    // Check for errors in current step
    Object.keys(form.state.fieldMeta).forEach((fieldName) => {
      if (fieldName.startsWith(`step${currentStep}.`)) {
        const fieldMeta = form.state.fieldMeta[fieldName as keyof typeof form.state.fieldMeta];
        if (fieldMeta?.errors && fieldMeta.errors.length > 0) {
          hasErrors = true;
          errors.push(fieldName);
          errorMessages.push(...fieldMeta.errors);
        }
      }
    });
    
    setValidationErrors(errorMessages);
    
    return { isValid: !hasErrors, errors };
  };

  const handleNext = async () => {
    const { isValid, errors } = await validateCurrentStep();
    
    if (!isValid) {
      // Focus on first error field
      if (errors.length > 0) {
        const firstErrorField = document.querySelector(`[name="${errors[0]}"]`) as HTMLElement;
        firstErrorField?.focus();
        firstErrorField?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    
    // Mark current step as completed
    setCompletedSteps(prev => new Set([...prev, currentStep]));
    setValidationErrors([]);
    
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
      // Save draft
      localStorage.setItem('buildsheet-draft', JSON.stringify(form.state.values));
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setValidationErrors([]);
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStepClick = async (stepNumber: number) => {
    // Allow going back without validation
    if (stepNumber < currentStep) {
      setValidationErrors([]);
      setCurrentStep(stepNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    
    // Validate current step before moving forward
    if (stepNumber > currentStep) {
      const { isValid, errors } = await validateCurrentStep();
      
      if (!isValid) {
        // Focus on first error field
        if (errors.length > 0) {
          const firstErrorField = document.querySelector(`[name="${errors[0]}"]`) as HTMLElement;
          firstErrorField?.focus();
          firstErrorField?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
      
      // Mark current step as completed
      setCompletedSteps(prev => new Set([...prev, currentStep]));
      setValidationErrors([]);
      setCurrentStep(stepNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveDraft = () => {
    localStorage.setItem('buildsheet-draft', JSON.stringify(form.state.values));
    alert('Draft saved!');
  };

  return (
    <TooltipProvider>
      <div className="max-w-4xl mx-auto">
      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          {STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1">
              <button
                type="button"
                onClick={() => handleStepClick(step.id)}
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
                  currentStep === step.id
                    ? 'border-primary bg-primary text-primary-foreground cursor-default'
                    : completedSteps.has(step.id)
                    ? 'border-success bg-success text-success-foreground cursor-pointer hover:bg-success/90'
                    : currentStep > step.id
                    ? 'border-primary bg-primary/20 text-primary cursor-pointer hover:bg-primary/30'
                    : 'border-border bg-background text-muted-foreground cursor-pointer hover:border-primary/50'
                }`}
                aria-label={`Go to ${step.title}`}
                aria-current={currentStep === step.id ? 'step' : undefined}
              >
                {completedSteps.has(step.id) ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  step.id
                )}
              </button>
              {index < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 transition-colors ${
                    currentStep > step.id ? 'bg-primary' : 'bg-border'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <h2 className="text-2xl font-semibold text-center">
          {STEPS[currentStep - 1].title}
        </h2>
        <p className="text-sm text-muted-foreground text-center mt-2">
          Step {currentStep} of {STEPS.length}
        </p>
      </div>

      {/* Validation Error Summary */}
      {validationErrors.length > 0 && (
        <div className="mb-6 p-4 bg-destructive/10 border border-destructive rounded-lg">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <h3 className="font-semibold text-destructive mb-2">Please fix the following errors:</h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-destructive">
                {validationErrors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Form Content */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="space-y-6"
      >
        {/* Step 1: Assembly Configuration */}
        {currentStep === 1 && <Step1Form form={form} />}

        {/* Step 2: Material Specifications */}
        {currentStep === 2 && <Step2Form form={form} />}

        {/* Step 3: Assembly Details */}
        {currentStep === 3 && <Step3Form form={form} />}

        {/* Step 4: Testing & Quality */}
        {currentStep === 4 && <Step4Form form={form} />}

        {/* Step 5: Shipping & Notes */}
        {currentStep === 5 && <Step5Form form={form} />}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="px-4 py-2 border rounded-md hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-4 py-2 border rounded-md hover:bg-muted transition-colors"
            >
              Save Draft
            </button>
          </div>

          {currentStep < STEPS.length ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Next
            </button>
          ) : (
            <button
              type="submit"
              className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Submit Build Sheet
            </button>
          )}
        </div>
      </form>
      </div>
    </TooltipProvider>
  );
}

// Step 1 Component
function Step1Form({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <form.Field
        name="step1.assemblyType"
        validators={{
          onChange: ({ value }) => {
            if (!value) return 'Assembly type is required';
            return undefined;
          },
        }}
      >
        {(field) => (
          <FormSelect
            label="Assembly Type"
            value={field.state.value || ''}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'air-cavity', label: 'Air Cavity' },
              { value: 'solid-state', label: 'Solid State' },
              { value: 'hybrid', label: 'Hybrid' },
            ]}
            placeholder="Select assembly type..."
            required
            helpText="Choose the assembly configuration that matches your requirements. Air Cavity provides hermetic sealing, Solid State offers compact packaging, and Hybrid combines both approaches."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field
        name="step1.waferType"
        validators={{
          onChange: ({ value }) => {
            if (!value) return 'Wafer type is required';
            return undefined;
          },
        }}
      >
        {(field) => (
          <FormSelect
            label="Wafer Type"
            value={field.state.value || ''}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'silicon', label: 'Silicon (Si)' },
              { value: 'gan', label: 'Gallium Nitride (GaN)' },
              { value: 'sic', label: 'Silicon Carbide (SiC)' },
            ]}
            placeholder="Select wafer type..."
            required
            helpText="Select the semiconductor material. Silicon is standard, GaN offers high frequency performance, and SiC provides high temperature/power capabilities."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field
        name="step1.quantity"
        validators={{
          onChange: ({ value }) => {
            if (!value || value < 1) return 'Quantity must be at least 1';
            if (value > 10000) return 'Quantity cannot exceed 10,000';
            return undefined;
          },
        }}
      >
        {(field) => (
          <FormInput
            label="Quantity"
            type="number"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as number)}
            min={1}
            max={10000}
            required
            helpText="Enter the number of units required (1-10,000). Larger quantities may qualify for volume pricing."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step1.priority">
        {(field) => (
          <FormRadioGroup
            label="Priority"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'standard', label: 'Standard' },
              { value: 'expedited', label: 'Expedited' },
              { value: 'rush', label: 'Rush' },
            ]}
            helpText="Standard: 4-6 weeks, Expedited: 2-3 weeks, Rush: 1 week (additional fees apply)"
          />
        )}
      </form.Field>
    </div>
  );
}

// Step 2 Component with Conditional Fields
function Step2Form({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <form.Field name="step2.substrateThickness">
        {(field) => (
          <FormInput
            label="Substrate Thickness (mm)"
            type="number"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as number)}
            min={0.1}
            max={10}
            step={0.1}
            required
            helpText="Typical range: 0.1-10mm. Thinner substrates offer better thermal performance but are more fragile."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      {/* Conditional: Silicon-specific fields */}
      <form.Subscribe selector={(state) => state.values.step1?.waferType}>
        {(waferType) => waferType === 'silicon' && (
          <div className="p-4 bg-muted/50 rounded-lg">
            <form.Field name="step2.dopingLevel">
              {(field) => (
                <FormSelect
                  label="Doping Level (Silicon)"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: 'low', label: 'Low' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'high', label: 'High' },
                  ]}
                  placeholder="Select doping level..."
                  required
                  helpText="Doping level affects conductivity. Low: <10^15 cm⁻³, Medium: 10^15-10^17 cm⁻³, High: >10^17 cm⁻³"
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      {/* Conditional: GaN-specific fields */}
      <form.Subscribe selector={(state) => state.values.step1?.waferType}>
        {(waferType) => waferType === 'gan' && (
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <form.Field name="step2.bufferLayer">
              {(field) => (
                <FormCheckbox
                  label="Buffer Layer Required (GaN)"
                  checked={field.state.value || false}
                  onChange={(checked) => field.handleChange(checked)}
                  helpText="Buffer layers reduce lattice mismatch and improve crystal quality for GaN growth."
                />
              )}
            </form.Field>

            <form.Subscribe selector={(state) => state.values.step2?.bufferLayer}>
              {(bufferLayer) => bufferLayer && (
                <form.Field name="step2.bufferThickness">
                  {(field) => (
                    <FormInput
                      label="Buffer Thickness (μm)"
                      type="number"
                      value={field.state.value || 0}
                      onChange={(value) => field.handleChange(value as number)}
                      min={0}
                      max={5}
                      step={0.1}
                      required
                      helpText="Typical buffer layer thickness: 0.5-3μm. Thicker layers provide better strain relief."
                      error={field.state.meta.errors?.[0]}
                    />
                  )}
                </form.Field>
              )}
            </form.Subscribe>
          </div>
        )}
      </form.Subscribe>

      {/* Conditional: SiC-specific fields */}
      <form.Subscribe selector={(state) => state.values.step1?.waferType}>
        {(waferType) => waferType === 'sic' && (
          <div className="p-4 bg-muted/50 rounded-lg">
            <form.Field name="step2.polytypeVariant">
              {(field) => (
                <FormSelect
                  label="Polytype Variant (SiC)"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: '4H', label: '4H-SiC' },
                    { value: '6H', label: '6H-SiC' },
                    { value: '3C', label: '3C-SiC' },
                  ]}
                  placeholder="Select polytype..."
                  required
                  helpText="4H-SiC: Best for power devices. 6H-SiC: High temperature applications. 3C-SiC: Lower cost, cubic structure."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      <form.Field name="step2.surfaceFinish">
        {(field) => (
          <FormSelect
            label="Surface Finish"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'polished', label: 'Polished' },
              { value: 'etched', label: 'Etched' },
              { value: 'as-cut', label: 'As-Cut' },
            ]}
            required
            helpText="Polished: Mirror finish for optical applications. Etched: Removes surface damage. As-Cut: Economical option."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step2.coatingRequired">
        {(field) => (
          <FormCheckbox
            label="Coating Required"
            checked={field.state.value}
            onChange={(checked) => field.handleChange(checked)}
            helpText="Add protective or functional coatings to the substrate surface."
          />
        )}
      </form.Field>

      <form.Subscribe selector={(state) => state.values.step2?.coatingRequired}>
        {(coatingRequired) => coatingRequired && (
          <div className="p-4 bg-muted/50 rounded-lg">
            <form.Field name="step2.coatingType">
              {(field) => (
                <FormSelect
                  label="Coating Type"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: 'anti-reflective', label: 'Anti-Reflective' },
                    { value: 'protective', label: 'Protective' },
                    { value: 'conductive', label: 'Conductive' },
                    { value: 'none', label: 'None' },
                  ]}
                  placeholder="Select coating type..."
                  required
                  helpText="AR: Reduces reflection. Protective: Prevents oxidation. Conductive: Improves electrical contact."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>
    </div>
  );
}

// Step 3 Component with Conditional Fields
function Step3Form({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <form.Field name="step3.bondingMethod">
        {(field) => (
          <FormSelect
            label="Bonding Method"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'wire-bond', label: 'Wire Bond' },
              { value: 'flip-chip', label: 'Flip Chip' },
              { value: 'die-attach', label: 'Die Attach' },
            ]}
            required
            helpText="Wire Bond: Traditional, reliable. Flip Chip: High density, better electrical performance. Die Attach: Direct mounting."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      {/* Conditional: Air Cavity fields */}
      <form.Subscribe selector={(state) => state.values.step1?.assemblyType}>
        {(assemblyType) => assemblyType === 'air-cavity' && (
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-sm mb-2">Air Cavity Configuration</h3>
            <form.Field name="step3.cavityDepth">
              {(field) => (
                <FormInput
                  label="Cavity Depth (mm)"
                  type="number"
                  value={field.state.value || 0}
                  onChange={(value) => field.handleChange(value as number)}
                  min={0.1}
                  max={5}
                  step={0.1}
                  required
                  helpText="Depth of the hermetic cavity. Must accommodate die height plus clearance (typically 0.5-3mm)."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>

            <form.Field name="step3.lidMaterial">
              {(field) => (
                <FormSelect
                  label="Lid Material"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: 'kovar', label: 'Kovar' },
                    { value: 'aluminum', label: 'Aluminum' },
                    { value: 'ceramic', label: 'Ceramic' },
                  ]}
                  placeholder="Select lid material..."
                  required
                  helpText="Kovar: Best CTE match. Aluminum: Lightweight. Ceramic: High reliability applications."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      {/* Conditional: Solid State fields */}
      <form.Subscribe selector={(state) => state.values.step1?.assemblyType}>
        {(assemblyType) => assemblyType === 'solid-state' && (
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-sm mb-2">Solid State Configuration</h3>
            <form.Field name="step3.encapsulantType">
              {(field) => (
                <FormSelect
                  label="Encapsulant Type"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: 'epoxy', label: 'Epoxy' },
                    { value: 'silicone', label: 'Silicone' },
                    { value: 'polyimide', label: 'Polyimide' },
                  ]}
                  placeholder="Select encapsulant..."
                  required
                  helpText="Epoxy: Standard, low cost. Silicone: High temperature. Polyimide: Excellent thermal stability."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      {/* Conditional: Hybrid fields */}
      <form.Subscribe selector={(state) => state.values.step1?.assemblyType}>
        {(assemblyType) => assemblyType === 'hybrid' && (
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-sm mb-2">Hybrid Configuration</h3>
            <form.Field name="step3.thermalInterface">
              {(field) => (
                <FormSelect
                  label="Thermal Interface Material"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: 'paste', label: 'Thermal Paste' },
                    { value: 'pad', label: 'Thermal Pad' },
                    { value: 'phase-change', label: 'Phase Change Material' },
                  ]}
                  placeholder="Select thermal interface..."
                  required
                  helpText="Paste: Best performance. Pad: Easy application. Phase-change: Combines benefits of both."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      <form.Field name="step3.leadFrame">
        {(field) => (
          <FormSelect
            label="Lead Frame Material"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'copper', label: 'Copper' },
              { value: 'alloy42', label: 'Alloy 42' },
              { value: 'custom', label: 'Custom' },
            ]}
            required
            helpText="Copper: Excellent conductivity. Alloy 42: Controlled CTE. Custom: Specify requirements separately."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step3.platingFinish">
        {(field) => (
          <FormSelect
            label="Plating Finish"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'gold', label: 'Gold' },
              { value: 'silver', label: 'Silver' },
              { value: 'tin', label: 'Tin' },
              { value: 'nickel', label: 'Nickel' },
            ]}
            required
            helpText="Gold: Best corrosion resistance. Silver: High conductivity. Tin: Solderable. Nickel: Barrier layer."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>
    </div>
  );
}

// Step 4 Component
function Step4Form({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="font-medium mb-4">Required Tests</h3>
        
        <form.Field name="step4.electricalTest">
          {(field) => (
            <FormCheckbox
              label="Electrical Testing"
              checked={field.state.value}
              onChange={(checked) => field.handleChange(checked)}
              helpText="Verify electrical parameters including voltage, current, and resistance specifications."
            />
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.step4?.electricalTest}>
          {(electricalTest) => electricalTest && (
            <div className="ml-6 space-y-3 p-4 bg-muted/50 rounded-lg">
              <form.Field name="step4.testVoltage">
                {(field) => (
                  <FormInput
                    label="Test Voltage (V)"
                    type="number"
                    value={field.state.value || 0}
                    onChange={(value) => field.handleChange(value as number)}
                    min={0}
                    max={1000}
                    required
                    helpText="Operating voltage for electrical testing. Typical range: 3.3V to 600V depending on application."
                    error={field.state.meta.errors?.[0]}
                  />
                )}
              </form.Field>

              <form.Field name="step4.testCurrent">
                {(field) => (
                  <FormInput
                    label="Test Current (A)"
                    type="number"
                    value={field.state.value || 0}
                    onChange={(value) => field.handleChange(value as number)}
                    min={0}
                    max={100}
                    step={0.1}
                    required
                    helpText="Maximum current for testing. Ensure it matches your device specifications."
                    error={field.state.meta.errors?.[0]}
                  />
                )}
              </form.Field>
            </div>
          )}
        </form.Subscribe>

        <form.Field name="step4.thermalTest">
          {(field) => (
            <FormCheckbox
              label="Thermal Testing"
              checked={field.state.value}
              onChange={(checked) => field.handleChange(checked)}
              helpText="Temperature cycling to verify reliability under thermal stress."
            />
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.step4?.thermalTest}>
          {(thermalTest) => thermalTest && (
            <div className="ml-6 space-y-3 p-4 bg-muted/50 rounded-lg">
              <form.Field name="step4.thermalCycles">
                {(field) => (
                  <FormInput
                    label="Thermal Cycles"
                    type="number"
                    value={field.state.value || 0}
                    onChange={(value) => field.handleChange(value as number)}
                    min={1}
                    max={1000}
                    required
                    helpText="Number of temperature cycles. Standard: 100-500 cycles. Automotive: 500-1000 cycles."
                    error={field.state.meta.errors?.[0]}
                  />
                )}
              </form.Field>

              <form.Field name="step4.maxTemperature">
                {(field) => (
                  <FormInput
                    label="Max Temperature (°C)"
                    type="number"
                    value={field.state.value || 0}
                    onChange={(value) => field.handleChange(value as number)}
                    min={-40}
                    max={200}
                    required
                    helpText="Peak temperature during thermal cycling. Common ranges: -40°C to 125°C (standard), up to 175°C (automotive)."
                    error={field.state.meta.errors?.[0]}
                  />
                )}
              </form.Field>
            </div>
          )}
        </form.Subscribe>

        <form.Field name="step4.visualInspection">
          {(field) => (
            <FormCheckbox
              label="Visual Inspection"
              checked={field.state.value}
              onChange={(checked) => field.handleChange(checked)}
              helpText="100% visual inspection for defects, contamination, and workmanship."
            />
          )}
        </form.Field>

        <form.Field name="step4.xrayInspection">
          {(field) => (
            <FormCheckbox
              label="X-Ray Inspection"
              checked={field.state.value}
              onChange={(checked) => field.handleChange(checked)}
              helpText="Non-destructive X-ray inspection to verify internal bond quality and voids."
            />
          )}
        </form.Field>
      </div>

      <form.Field name="step4.qualityLevel">
        {(field) => (
          <FormSelect
            label="Quality Level"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'standard', label: 'Standard' },
              { value: 'automotive', label: 'Automotive' },
              { value: 'aerospace', label: 'Aerospace' },
              { value: 'military', label: 'Military' },
            ]}
            required
            helpText="Standard: Commercial. Automotive: AEC-Q100/200. Aerospace: AS9100. Military: MIL-STD-883."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step4.documentation">
        {(field) => (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Required Documentation</label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-muted text-muted-foreground hover:bg-muted-foreground hover:text-muted transition-colors"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">Select all documentation required with your shipment. Additional fees may apply.</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="space-y-2">
              {[
                { value: 'coc', label: 'Certificate of Conformance' },
                { value: 'test-report', label: 'Test Report' },
                { value: 'material-cert', label: 'Material Certification' },
                { value: 'traceability', label: 'Traceability Documentation' },
              ].map((doc) => (
                <FormCheckbox
                  key={doc.value}
                  label={doc.label}
                  checked={field.state.value?.includes(doc.value as any) || false}
                  onChange={(checked) => {
                    const current = field.state.value || [];
                    if (checked) {
                      field.handleChange([...current, doc.value] as any);
                    } else {
                      field.handleChange(current.filter((v: string) => v !== doc.value) as any);
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </form.Field>
    </div>
  );
}

// Step 5 Component
function Step5Form({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <form.Field name="step5.shippingMethod">
        {(field) => (
          <FormSelect
            label="Shipping Method"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'standard', label: 'Standard (5-7 days)' },
              { value: 'express', label: 'Express (2-3 days)' },
              { value: 'overnight', label: 'Overnight' },
              { value: 'pickup', label: 'Customer Pickup' },
            ]}
            required
            helpText="Standard: Most economical. Express: Faster delivery. Overnight: Next business day. Pickup: No shipping charges."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step5.packagingType">
        {(field) => (
          <FormSelect
            label="Packaging Type"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as any)}
            options={[
              { value: 'tray', label: 'Tray' },
              { value: 'tape-reel', label: 'Tape & Reel' },
              { value: 'tube', label: 'Tube' },
              { value: 'bulk', label: 'Bulk' },
            ]}
            required
            helpText="Tray: ESD-safe trays. Tape & Reel: Automated pick-and-place. Tube: Manual assembly. Bulk: Lowest cost."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Subscribe selector={(state) => state.values.step5?.packagingType}>
        {(packagingType) => packagingType === 'tape-reel' && (
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-sm mb-2">Tape & Reel Configuration</h3>
            
            <form.Field name="step5.reelSize">
              {(field) => (
                <FormSelect
                  label="Reel Size"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: '7-inch', label: '7 inch' },
                    { value: '13-inch', label: '13 inch' },
                    { value: '15-inch', label: '15 inch' },
                  ]}
                  placeholder="Select reel size..."
                  required
                  helpText="7-inch: Up to 1000 units. 13-inch: Up to 5000 units. 15-inch: Up to 10000 units."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>

            <form.Field name="step5.orientation">
              {(field) => (
                <FormRadioGroup
                  label="Component Orientation"
                  value={field.state.value || ''}
                  onChange={(value) => field.handleChange(value as any)}
                  options={[
                    { value: 'face-up', label: 'Face Up' },
                    { value: 'face-down', label: 'Face Down' },
                  ]}
                  required
                  helpText="Orientation of components in the tape. Must match your pick-and-place machine settings."
                  error={field.state.meta.errors?.[0]}
                />
              )}
            </form.Field>
          </div>
        )}
      </form.Subscribe>

      <form.Field name="step5.poNumber">
        {(field) => (
          <FormInput
            label="PO Number"
            type="text"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as string)}
            placeholder="Enter purchase order number"
            required
            helpText="Your company's purchase order number for tracking and invoicing."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step5.requestedDeliveryDate">
        {(field) => (
          <FormInput
            label="Requested Delivery Date"
            type="date"
            value={field.state.value}
            onChange={(value) => field.handleChange(value as string)}
            required
            helpText="Target delivery date. Lead times vary by configuration and priority level."
            error={field.state.meta.errors?.[0]}
          />
        )}
      </form.Field>

      <form.Field name="step5.specialInstructions">
        {(field) => (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Special Instructions</label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-muted text-muted-foreground hover:bg-muted-foreground hover:text-muted transition-colors"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">Any special handling, packaging, labeling, or delivery requirements.</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <Textarea
              value={field.state.value || ''}
              onChange={(e) => field.handleChange(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Any special handling or delivery instructions..."
            />
            <p className="text-xs text-muted-foreground">
              {(field.state.value || '').length}/500 characters
            </p>
          </div>
        )}
      </form.Field>
    </div>
  );
}

