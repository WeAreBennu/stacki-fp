// Package questions shared by the standard, overmold and BGA package modules.
// Every package module keeps step id "package" with "provider" (and, where it
// applies, "decapsulation"): wire-bond reads them as build.package.package.*.
import type { FormField } from '../../forms/types';
import { count, length, opt, radio, text, when, yesNo } from './fields';

export const byCustomer = when('package.provider', 'customer');

export const provider = (): FormField =>
  radio('provider', 'Packages provided by', [opt('qp', 'QP'), opt('customer', 'Customer')]);

export const customerPackageSize = (): FormField[] => [
  length('pad_length', 'Die attach pad length', { showIf: byCustomer }),
  length('pad_width', 'Die attach pad width', { showIf: byCustomer }),
  length('package_height', 'Package height', { showIf: byCustomer }),
];

export const decapsulation = (label: string): FormField => yesNo('decapsulation', label, { showIf: byCustomer });

export const packageDetails = (): FormField[] => [
  text('project_name', 'Project name'),
  count('pin_count', 'Pin count'),
  length('lead_pitch', 'Lead pitch'),
  count('die_per_package', 'Die per package'),
  count('wire_count', 'Wire count'),
  count('package_quantity', 'Quantity'),
  length('body_size', 'Body size'),
];

export const balling = (): FormField[] => [
  yesNo('bga_balling', 'BGA balling required?'),
  length('ball_size', 'Ball size', { showIf: when('package.bga_balling', 'yes') }),
  text('ball_composition', 'Ball composition', { showIf: when('package.bga_balling', 'yes') }),
];
