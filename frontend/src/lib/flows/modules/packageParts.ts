// Package questions shared by the standard and overmold package modules.
// Every package module keeps step id "package" with "provider" (and, where it
// applies, "decapsulation"): wire-bond reads them as build.package.package.*.
import type { FormField } from '../../forms/types';
import { count, email, length, opt, optional, radio, text, when, yesNo } from './fields';

export const byCustomer = when('package.provider', 'customer');

export const provider = (): FormField =>
  radio('provider', 'Packages provided by', [opt('qp', 'QP'), opt('customer', 'Customer')]);

export const customerPackageSize = (): FormField[] => [
  length('pad_length', 'Die attach pad length', { ...optional, showIf: byCustomer }),
  length('pad_width', 'Die attach pad width', { ...optional, showIf: byCustomer }),
  length('package_height', 'Package height', { ...optional, showIf: byCustomer }),
];

export const decapsulation = (label: string): FormField => yesNo('decapsulation', label, { showIf: byCustomer });

export const packageDetails = (): FormField[] => [
  text('project_name', 'Project name'),
  count('pin_count', 'Pin count'),
  length('lead_pitch', 'Lead pitch'),
  count('die_per_package', 'Die per package'),
  count('wire_count', 'Wire count'),
  count('package_quantity', 'Quantity'),
  length('body_length', 'Body length'),
  length('body_width', 'Body width'),
];

export const balling = (): FormField[] => [
  yesNo('bga_balling', 'BGA balling required?'),
  length('ball_size', 'Ball size', { showIf: when('package.bga_balling', 'yes') }),
  text('ball_composition', 'Ball composition', { showIf: when('package.bga_balling', 'yes') }),
];

export const firstArticleFields = (stepId: string): FormField[] => [
  yesNo('first_article', 'First article approval?', {
    helpText: '(note: job may be delayed pending approval; ship date may be adjusted). Approval requires a quick response.',
  }),
  email('first_article_email', 'Quick-response contact email', {
    ...optional,
    showIf: when(`${stepId}.first_article`, 'yes'),
  }),
  text('first_article_phone', 'Quick-response contact phone', {
    type: 'tel',
    ...optional,
    showIf: when(`${stepId}.first_article`, 'yes'),
  }),
];
