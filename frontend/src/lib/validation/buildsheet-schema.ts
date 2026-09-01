import { z } from 'zod';

// Step 1: Assembly Configuration
export const assemblyConfigSchema = z.object({
  assemblyType: z.enum(['air-cavity', 'solid-state', 'hybrid'], {
    required_error: 'Assembly type is required',
  }),
  waferType: z.enum(['silicon', 'gan', 'sic'], {
    required_error: 'Wafer type is required',
  }),
  quantity: z.number().min(1, 'Quantity must be at least 1').max(10000),
  priority: z.enum(['standard', 'expedited', 'rush']),
});

// Step 2: Material Specifications (conditional based on waferType)
export const materialSpecsSchema = z.object({
  // Always required
  substrateThickness: z.number().min(0.1).max(10),
  
  // Conditional: Only for silicon wafers
  dopingLevel: z.enum(['low', 'medium', 'high']).optional(),
  
  // Conditional: Only for GaN wafers
  bufferLayer: z.boolean().optional(),
  bufferThickness: z.number().min(0).max(5).optional(),
  
  // Conditional: Only for SiC wafers
  polytypeVariant: z.enum(['4H', '6H', '3C']).optional(),
  
  // Common fields
  surfaceFinish: z.enum(['polished', 'etched', 'as-cut']),
  coatingRequired: z.boolean(),
  coatingType: z.enum(['anti-reflective', 'protective', 'conductive', 'none']).optional(),
});

// Step 3: Assembly Details (conditional based on assemblyType)
export const assemblyDetailsSchema = z.object({
  // Always required
  bondingMethod: z.enum(['wire-bond', 'flip-chip', 'die-attach']),
  
  // Conditional: Only for air-cavity
  cavityDepth: z.number().min(0.1).max(5).optional(),
  lidMaterial: z.enum(['kovar', 'aluminum', 'ceramic']).optional(),
  
  // Conditional: Only for solid-state
  encapsulantType: z.enum(['epoxy', 'silicone', 'polyimide']).optional(),
  
  // Conditional: Only for hybrid
  thermalInterface: z.enum(['paste', 'pad', 'phase-change']).optional(),
  
  // Common fields
  leadFrame: z.enum(['copper', 'alloy42', 'custom']),
  platingFinish: z.enum(['gold', 'silver', 'tin', 'nickel']),
});

// Step 4: Testing & Quality
export const testingQualitySchema = z.object({
  electricalTest: z.boolean(),
  thermalTest: z.boolean(),
  visualInspection: z.boolean(),
  xrayInspection: z.boolean(),
  
  // Conditional: Only if electricalTest is true
  testVoltage: z.number().min(0).max(1000).optional(),
  testCurrent: z.number().min(0).max(100).optional(),
  
  // Conditional: Only if thermalTest is true
  thermalCycles: z.number().min(1).max(1000).optional(),
  maxTemperature: z.number().min(-40).max(200).optional(),
  
  qualityLevel: z.enum(['standard', 'automotive', 'aerospace', 'military']),
  documentation: z.array(z.enum(['coc', 'test-report', 'material-cert', 'traceability'])),
});

// Step 5: Shipping & Notes
export const shippingNotesSchema = z.object({
  shippingMethod: z.enum(['standard', 'express', 'overnight', 'pickup']),
  packagingType: z.enum(['tray', 'tape-reel', 'tube', 'bulk']),
  
  // Conditional: Only for tape-reel
  reelSize: z.enum(['7-inch', '13-inch', '15-inch']).optional(),
  orientation: z.enum(['face-up', 'face-down']).optional(),
  
  specialInstructions: z.string().max(500).optional(),
  poNumber: z.string().min(1, 'PO number is required'),
  requestedDeliveryDate: z.string().min(1, 'Delivery date is required'),
});

// Combined schema with refinements for cross-field validation
export const buildSheetSchema = z.object({
  step1: assemblyConfigSchema,
  step2: materialSpecsSchema,
  step3: assemblyDetailsSchema,
  step4: testingQualitySchema,
  step5: shippingNotesSchema,
}).refine((data) => {
  // Silicon-specific validation
  if (data.step1.waferType === 'silicon' && !data.step2.dopingLevel) {
    return false;
  }
  
  // GaN-specific validation
  if (data.step1.waferType === 'gan' && data.step2.bufferLayer && !data.step2.bufferThickness) {
    return false;
  }
  
  // SiC-specific validation
  if (data.step1.waferType === 'sic' && !data.step2.polytypeVariant) {
    return false;
  }
  
  // Air cavity validation
  if (data.step1.assemblyType === 'air-cavity' && (!data.step3.cavityDepth || !data.step3.lidMaterial)) {
    return false;
  }
  
  // Solid state validation
  if (data.step1.assemblyType === 'solid-state' && !data.step3.encapsulantType) {
    return false;
  }
  
  // Hybrid validation
  if (data.step1.assemblyType === 'hybrid' && !data.step3.thermalInterface) {
    return false;
  }
  
  // Electrical test validation
  if (data.step4.electricalTest && (!data.step4.testVoltage || !data.step4.testCurrent)) {
    return false;
  }
  
  // Thermal test validation
  if (data.step4.thermalTest && (!data.step4.thermalCycles || !data.step4.maxTemperature)) {
    return false;
  }
  
  // Tape reel validation
  if (data.step5.packagingType === 'tape-reel' && (!data.step5.reelSize || !data.step5.orientation)) {
    return false;
  }
  
  // Coating validation
  if (data.step2.coatingRequired && !data.step2.coatingType) {
    return false;
  }
  
  return true;
}, {
  message: 'Please complete all required conditional fields',
});

export type BuildSheetFormData = z.infer<typeof buildSheetSchema>;
