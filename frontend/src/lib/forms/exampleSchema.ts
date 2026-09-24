// Example form schema
// Demonstrates multi-step form with conditional logic and auto-calculation

import type { FormSchema } from './types';

export const exampleBuildSheetSchema: FormSchema = {
  id: 'build-sheet-v1',
  slug: 'build-sheet-form',
  name: 'Build Sheet Form',
  description: 'Multi-step build sheet with conditional logic',
  version: 1,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  created_by: 'system',
  
  steps: [
    {
      id: 'step_1_service_selection',
      title: 'Service Selection',
      description: 'Select the services you need',
      fields: [
        {
          id: 'company_name',
          type: 'text',
          label: 'Company Name',
          placeholder: 'Enter your company name',
          validation: {
            required: true,
          },
        },
        {
          id: 'contact_email',
          type: 'email',
          label: 'Contact Email',
          placeholder: 'email@example.com',
          validation: {
            required: true,
          },
        },
        {
          id: 'service_type',
          type: 'checkbox',
          label: 'Services Required',
          multiple: true,
          options: [
            { label: 'Back Grinding', value: 'back_grinding' },
            { label: 'Dicing', value: 'dicing' },
            { label: 'Assembly', value: 'assembly' },
            { label: 'OCPP/OMPP', value: 'ocpp_ompp' },
          ],
          validation: {
            required: true,
          },
        },
      ],
    },
    
    {
      id: 'step_2_back_grinding',
      title: 'Back Grinding Specifications',
      description: 'Provide details for back grinding service',
      
      // Only show if back_grinding was selected
      showIf: [
        {
          field: 'step_1_service_selection.service_type',
          operator: 'contains',
          value: 'back_grinding',
        },
      ],
      
      fields: [
        {
          id: 'wafer_thickness',
          type: 'unit',
          label: 'Initial Wafer Thickness',
          helpText: 'Thickness before grinding',
          units: [
            { label: 'μm', value: 'um', conversionFactor: 1 },
            { label: 'mm', value: 'mm', conversionFactor: 1000 },
            { label: 'mil', value: 'mil', conversionFactor: 25.4 },
          ],
          validation: {
            required: true,
          },
        },
        {
          id: 'target_thickness',
          type: 'unit',
          label: 'Target Thickness',
          helpText: 'Desired thickness after grinding',
          units: [
            { label: 'μm', value: 'um', conversionFactor: 1 },
            { label: 'mm', value: 'mm', conversionFactor: 1000 },
            { label: 'mil', value: 'mil', conversionFactor: 25.4 },
          ],
          validation: {
            required: true,
          },
        },
        {
          id: 'surface_finish',
          type: 'select',
          label: 'Surface Finish',
          options: [
            { label: 'Standard', value: 'standard' },
            { label: 'Mirror Polish', value: 'mirror' },
            { label: 'Textured', value: 'textured' },
          ],
          validation: {
            required: true,
          },
        },
      ],
    },
    
    {
      id: 'step_3_dicing',
      title: 'Dicing Specifications',
      description: 'Provide details for dicing service',
      
      // Only show if dicing was selected
      showIf: [
        {
          field: 'step_1_service_selection.service_type',
          operator: 'contains',
          value: 'dicing',
        },
      ],
      
      fields: [
        {
          id: 'die_width',
          type: 'number',
          label: 'Die Width (mm)',
          validation: {
            required: true,
            min: 0.1,
            max: 1000,
          },
        },
        {
          id: 'die_length',
          type: 'number',
          label: 'Die Length (mm)',
          validation: {
            required: true,
            min: 0.1,
            max: 1000,
          },
        },
        {
          id: 'street_width',
          type: 'number',
          label: 'Street Width (μm)',
          helpText: 'Width of the cutting street',
          validation: {
            required: true,
            min: 10,
            max: 500,
          },
        },
        {
          id: 'total_width',
          type: 'number',
          label: 'Total Width (mm)',
          helpText: 'Auto-calculated: die width + street width',
          
          // Auto-calculate based on previous fields
          calculate: {
            formula: 'step_3_dicing.die_width + (step_3_dicing.street_width / 1000)',
            dependencies: ['step_3_dicing.die_width', 'step_3_dicing.street_width'],
          },
        },
        {
          id: 'blade_type',
          type: 'select',
          label: 'Blade Type',
          options: [
            { label: 'Resin Bond', value: 'resin' },
            { label: 'Metal Bond', value: 'metal' },
            { label: 'Hybrid', value: 'hybrid' },
          ],
          validation: {
            required: true,
          },
        },
      ],
    },
    
    {
      id: 'step_4_assembly',
      title: 'Assembly Specifications',
      description: 'Provide details for assembly service',
      
      // Only show if assembly was selected
      showIf: [
        {
          field: 'step_1_service_selection.service_type',
          operator: 'contains',
          value: 'assembly',
        },
      ],
      
      fields: [
        {
          id: 'package_type',
          type: 'select',
          label: 'Package Type',
          options: [
            { label: 'QFN', value: 'qfn' },
            { label: 'BGA', value: 'bga' },
            { label: 'LGA', value: 'lga' },
            { label: 'Custom', value: 'custom' },
          ],
          validation: {
            required: true,
          },
        },
        {
          id: 'custom_package_details',
          type: 'textarea',
          label: 'Custom Package Details',
          placeholder: 'Describe your custom package requirements',
          
          // Only show if custom package was selected
          showIf: [
            {
              field: 'step_4_assembly.package_type',
              operator: 'eq',
              value: 'custom',
            },
          ],
          
          validation: {
            required: true,
          },
        },
        {
          id: 'die_attach_method',
          type: 'radio',
          label: 'Die Attach Method',
          options: [
            { label: 'Epoxy', value: 'epoxy' },
            { label: 'Solder', value: 'solder' },
            { label: 'Adhesive Film', value: 'film' },
          ],
          validation: {
            required: true,
          },
        },
        {
          id: 'wire_bonding',
          type: 'checkbox',
          label: 'Wire Bonding Required',
        },
        {
          id: 'wire_type',
          type: 'select',
          label: 'Wire Type',
          options: [
            { label: 'Gold', value: 'gold' },
            { label: 'Aluminum', value: 'aluminum' },
            { label: 'Copper', value: 'copper' },
          ],
          
          // Only show if wire bonding is required
          showIf: [
            {
              field: 'step_4_assembly.wire_bonding',
              operator: 'eq',
              value: true,
            },
          ],
          
          validation: {
            required: true,
          },
        },
      ],
    },
    
    {
      id: 'step_5_review',
      title: 'Review & Submit',
      description: 'Review your selections and submit',
      fields: [
        {
          id: 'quantity',
          type: 'number',
          label: 'Quantity',
          helpText: 'Number of units required',
          validation: {
            required: true,
            min: 1,
          },
        },
        {
          id: 'required_date',
          type: 'date',
          label: 'Required Delivery Date',
          validation: {
            required: true,
          },
        },
        {
          id: 'special_instructions',
          type: 'textarea',
          label: 'Special Instructions',
          placeholder: 'Any additional requirements or notes',
        },
      ],
    },
  ],
};
