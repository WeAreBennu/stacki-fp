// Marking, shared by every build type (board: Marking module).
import type { ModuleSeed } from '../types';
import { anyOf, opt, optional, radio, text, upload, when, yesNo } from './fields';

const marked = when('marking.marking_type', 'none', 'neq');
const artwork = anyOf(when('marking.marking_type', 'pad_print'), when('marking.marking_type', 'laser'));

export const marking: ModuleSeed = {
  slug: 'marking',
  name: 'Marking',
  description:
    'Marking type, artwork, pin 1 and serialization. Left out for now: character limits by package size (lookup data, being defined by QP).',
  steps: [
    {
      id: 'marking',
      title: 'Marking',
      fields: [
        yesNo('pin1_mark', 'Mark pin 1 on the device?', {
          helpText: 'A pin 1 dot is allowed even with no other marking.',
        }),
        radio('marking_type', 'Marking type', [
          opt('none', 'No marking'), opt('hand', 'Hand mark'),
          opt('pad_print', 'Pad print, white ink'), opt('laser', 'Laser mark'),
        ]),
        text('hand_mark_text', 'Marking text, up to 3 characters', {
          showIf: when('marking.marking_type', 'hand'),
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
          showIf: when('marking.serialization', 'yes'),
        }),
      ],
    },
  ],
};
