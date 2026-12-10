// Standard wire size pull-down options for Gold and Aluminum (#269).
import type { SelectOption } from '../../forms/types';
import { opt, when } from './fields';

const gold = when('bonding.wire_type', 'gold');
const aluminum = when('bonding.wire_type', 'aluminum');

const goldOpt = (value: string, label: string): SelectOption => ({ value, label, showIf: gold });
const aluminumOpt = (value: string, label: string): SelectOption => ({ value, label, showIf: aluminum });

export const WIRE_SIZE_OPTIONS: SelectOption[] = [
  goldOpt('gold_0.6', 'Gold Wire .6 mil (Die Bond Pad Size: >35 microns)'),
  goldOpt('gold_0.7', 'Gold Wire .7 mil (Die Bond Pad Size: >40 microns)'),
  goldOpt('gold_0.8', 'Gold Wire .8 mil (Die Bond Pad Size: >45 microns)'),
  goldOpt('gold_1.0', 'Gold Wire 1.0 mil (Die Bond Pad Size: >50 microns)'),
  goldOpt('gold_1.2', 'Gold Wire 1.2 mil (Die Bond Pad Size: >65 microns)'),
  goldOpt('gold_1.3', 'Gold Wire 1.3 mil (Die Bond Pad Size: >75 microns)'),
  goldOpt('gold_1.5', 'Gold Wire 1.5 mil (Die Bond Pad Size: >80 microns)'),
  goldOpt('gold_2.0', 'Gold Wire 2.0 mil (Die Bond Pad Size: >150 microns)'),
  aluminumOpt('al_1', 'Aluminum Wire 1 mil (Die Bond Pad Size: >60x80 microns)'),
  aluminumOpt('al_1.25', 'Aluminum Wire 1.25 mil'),
  aluminumOpt('al_5', 'Aluminum Wire 5 mil (Die Bond Pad Size: >381x635 microns)'),
  aluminumOpt('al_10', 'Aluminum Wire 10 mil (Die Bond Pad Size: >635x1,016 microns)'),
  aluminumOpt('al_15', 'Aluminum Wire 15 mil (Die Bond Pad Size: >1,016x1,524 microns)'),
  aluminumOpt('al_20', 'Aluminum Wire 20 mil (Die Bond Pad Size: >1,270x2,032 microns)'),
  opt('na', 'Not Applicable'),
];
