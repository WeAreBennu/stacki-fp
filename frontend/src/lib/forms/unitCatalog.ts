// Known units by family, each with its factor to the family's base unit
// (length: microns, mass: grams, time: seconds). Formulas and cross-field
// rules read stored { value, unit } values through this catalog, so two
// fields always meet in one base whatever units their builders listed.

export type UnitFamily = 'length' | 'mass' | 'time';

interface CatalogUnit {
  family: UnitFamily;
  factor: number;
}

const UNIT_CATALOG: Record<string, CatalogUnit> = {
  nm: { family: 'length', factor: 0.001 },
  um: { family: 'length', factor: 1 },
  mil: { family: 'length', factor: 25.4 },
  mm: { family: 'length', factor: 1000 },
  cm: { family: 'length', factor: 10000 },
  in: { family: 'length', factor: 25400 },
  m: { family: 'length', factor: 1000000 },
  mg: { family: 'mass', factor: 0.001 },
  g: { family: 'mass', factor: 1 },
  kg: { family: 'mass', factor: 1000 },
  ms: { family: 'time', factor: 0.001 },
  s: { family: 'time', factor: 1 },
  min: { family: 'time', factor: 60 },
  h: { family: 'time', factor: 3600 },
};

export function catalogUnit(unit: string | undefined): CatalogUnit | undefined {
  return unit && Object.hasOwn(UNIT_CATALOG, unit) ? UNIT_CATALOG[unit] : undefined;
}

export function unitFamilyOf(unit: string): UnitFamily | undefined {
  return catalogUnit(unit)?.family;
}

// The families a field's units span, when there is more than one. Units the
// catalog does not know are left out.
export function mixedUnitFamilies(units: Array<{ value: string }>): UnitFamily[] {
  const families = new Set<UnitFamily>();
  for (const unit of units) {
    const family = unitFamilyOf(unit.value);
    if (family) families.add(family);
  }
  return families.size > 1 ? [...families] : [];
}
