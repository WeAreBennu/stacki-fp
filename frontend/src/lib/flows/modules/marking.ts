// Marking, shared by every build type (board: Marking module).
import type { ConditionGroup } from '../../forms/types';
import type { ModuleSeed } from '../types';
import { anyOf, checks, opt, optional, radio, text, upload, when, yesNo } from './fields';

// Glass lids cannot be marked. Every marking question checks this itself: an
// answer given before the lid changed stays in the draft.
const canMark = when('build.meta.glassLids', 'all', 'neq');
const marked = [...canMark, ...when('marking.marking_type', 'none', 'neq')];
const artwork: ConditionGroup = {
  logic: 'AND',
  rules: [...canMark, anyOf(when('marking.marking_type', 'pad_print'), when('marking.marking_type', 'laser'))],
};

export const marking: ModuleSeed = {
  slug: 'marking',
  name: 'Marking',
  description:
    'Marking type, artwork, pin 1 and serialization, or how to identify packages with glass lids, which cannot be marked. Left out for now: character limits by package size (lookup data, being defined by QP).',
  steps: [
    {
      id: 'marking',
      title: 'Marking',
      fields: [
        checks('glass_lid_identification', 'Identification for glass lids', [
          opt('scribe', 'Scribe the gelpack location on the back of the package'), opt('outside_label', 'Outside label'),
        ], {
          ...optional,
          helpText: 'Glass lids cannot be marked. Any other marking on this page is only for packages without a glass lid.',
          showIf: when('build.meta.glassLids', 'none', 'neq'),
        }),
        yesNo('pin1_mark', 'Mark pin 1 on the device?', {
          showIf: canMark,
          helpText: 'A pin 1 dot is allowed even with no other marking.',
        }),
        radio('marking_type', 'Marking type', [
          opt('none', 'No marking'), opt('hand', 'Hand mark'),
          opt('pad_print', 'Pad print, white ink'), opt('laser', 'Laser mark'),
        ], { showIf: canMark }),
        text('hand_mark_text', 'Marking text, up to 3 characters', {
          showIf: [...canMark, ...when('marking.marking_type', 'hand')],
          validation: { required: true, pattern: '^.{1,3}$', patternMessage: 'Use up to 3 characters' },
        }),
        upload('artwork', 'Artwork (PDF, Word or text)', { accept: '.pdf,.doc,.docx,.txt', showIf: artwork }),
        text('marking_text', 'Marking text', { ...optional, showIf: artwork }),
        {
          id: 'pin1_orientation',
          type: 'pin1_orientation',
          label: 'Pin 1 corner and how the marking sits relative to it',
          validation: { required: true },
          showIf: marked,
        },
        yesNo('serialization', 'Serialization?', {
          helpText: '(MAY INCREASE MARKING COSTS/LEADTIME)',
          showIf: marked,
        }),
        text('serialization_description', 'Please describe and define the starting serial number.', {
          showIf: [...canMark, ...when('marking.serialization', 'yes')],
        }),
      ],
    },
  ],
};
