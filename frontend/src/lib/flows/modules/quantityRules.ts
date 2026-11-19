// Quantity checks (#200). Seal quantities add up to the build's package
// quantity: QP reviews a sheet where they do not (QP's "backend check",
// 10-15 call). Shipping splits add up to the order total, all builds
// together: a warning only. Both are skipped while a side has no answer, so
// an order without builds (wafer prep only) is not checked.
import type { FieldRule } from '../../forms/ruleTypes';

const BUILD_QUANTITY = 'build.package.package.package_quantity';

export const sealQuantityRule = (group: string, child: string): FieldRule => ({
  id: 'seal_quantity_total',
  field: group,
  left: { ref: `sealing.${group}`, aggregate: 'sum', child },
  operator: 'eq',
  right: { ref: BUILD_QUANTITY },
  severity: 'review',
  message: 'The sealing quantities should add up to the build quantity on the package page.',
});

export const shippingSplitRule = (): FieldRule => ({
  id: 'ship_split_total',
  field: 'ship_splits',
  left: { ref: 'shipping.ship_splits', aggregate: 'sum', child: 'split_quantity' },
  operator: 'eq',
  right: { ref: 'builds.package.package.package_quantity', aggregate: 'total' },
  severity: 'warning',
  message: 'The quantities for each address should add up to the quantity of all builds together.',
});
