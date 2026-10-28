// QP Technologies style guide values used for the submission PDF, taken
// from the portal's design system (QP Style Guide, August 2020): QP
// Crimson header band, charcoal ink, hairline/heavy rules.
import { rgb } from 'pdf-lib';

export const PDF_COLORS = {
  band: rgb(0x99 / 255, 0x1a / 255, 0x2f / 255), // qp-red-700
  ink: rgb(0x33 / 255, 0x33 / 255, 0x33 / 255), // k-80
  mutedInk: rgb(0x59 / 255, 0x59 / 255, 0x59 / 255), // k-65
  ruleStrong: rgb(0x33 / 255, 0x33 / 255, 0x33 / 255), // border-strong (k-80)
  ruleHairline: rgb(0xcc / 255, 0xcc / 255, 0xcc / 255), // border (k-20)
  white: rgb(1, 1, 1),
};

export const PDF_PAGE = {
  width: 612, // US Letter, points
  height: 792,
  margin: 48,
};

export const PDF_TEXT = {
  title: 16,
  sectionHeading: 12,
  label: 9,
  body: 10,
  small: 8,
};
