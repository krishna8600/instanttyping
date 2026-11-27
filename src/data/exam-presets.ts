export type PresetId =
  | 'ssc-chsl'
  | 'ssc-dest'
  | 'ssc-deo'
  | 'uk-admin'
  | 'uk-data-entry'
  | 'mobile-2m';

export interface ExamPreset {
  id: PresetId;
  durationSeconds: number;
  targetWpm: number;
  targetKdph?: number;
  minAccuracy: number;
  scoringKind: 'ssc' | 'uk' | 'mobile';
  passageWords: string[];
  labelKey: string;
  descKey: string;
}

const SSC_PROSE_PASSAGE =
  'Public administration relies on accurate record keeping, timely correspondence, and clear verification of official documents. Clerical staff review daily registers, confirm applicant identification numbers, cross-check dispatch logs, and prepare concise summaries for department heads. When drafting formal notices, attention to punctuation, paragraph spacing, and numerical precision prevents costly delays across district offices and citizen service desks. Consistent keyboard control allows candidates to maintain steady pacing over extended ten and fifteen minute typing assessments without sacrificing clarity or accuracy.';

const SSC_PROSE_SECOND =
  'Digital governance initiatives connect regional treasuries, municipal portals, and public grievance cells through standardized electronic workflows. Each operator enters verified ledger figures, validates postal codes, updates file movement timestamps, and archives signed acknowledgements. Because a single transposed digit can alter an entire voucher schedule, steady rhythm matters far more than brief bursts of speed. Regular timed prose practice builds the calm focus required to clear key depression benchmarks cleanly.';

const SSC_DEO_PROSE =
  'Audit teams compile quarterly expenditure statements, reconcile treasury vouchers, and validate departmental asset registers across central and state offices. Data entry operators process statistical tables, verify alphanumeric voucher codes, tabulate revenue receipts, and prepare structured returns for senior reviewing officers. Maintaining uniform finger rhythm at fifteen thousand key depressions per hour demands calm posture, light keystrokes, and minimal corrective backspacing across long technical passages.';

const UK_ADMIN_PROSE =
  'The local council programme coordinates housing applications, library renewals, and community centre bookings throughout the financial year. Administrative officers draft letters to residents, organise committee minutes before Tuesday briefings, and verify invoices received from regional suppliers. Careful attention to British spelling, formal salutations, and date formatting ensures every public response meets service standards and avoids unnecessary follow-up enquiries.';

const UK_DATA_ENTRY_PROSE =
  'Invoice 4082 settled 19 March at 450.75 pounds for Manchester depot Maintenance Unit 12. Ledger batch 7791 checked 98.5 percent complete by 14:30 GMT with zero missing reference codes. Client programme Ref UK-904B transferred 1,280 units to Leeds distribution centre ahead of Friday dispatch. Verify cheque numbers 33108 and 33109 against summary schedule B before closing the regional account.';

const MOBILE_SHORT_WORDS =
  'time work note plan home call send read text link fast chat mail help open next good near today later check start clear ready steady phone quick screen thumb pace type goal streak daily habit track focus keep moving';

const tokenize = (s: string): string[] => s.trim().split(/\s+/);

export const EXAM_PRESETS: Record<PresetId, ExamPreset> = {
  'ssc-chsl': {
    id: 'ssc-chsl',
    durationSeconds: 600,
    targetWpm: 35,
    targetKdph: 10500,
    minAccuracy: 95,
    scoringKind: 'ssc',
    passageWords: tokenize(`${SSC_PROSE_PASSAGE} ${SSC_PROSE_SECOND}`),
    labelKey: 'options.preset_ssc_chsl',
    descKey: 'results.preset_desc_ssc_chsl',
  },
  'ssc-dest': {
    id: 'ssc-dest',
    durationSeconds: 900,
    targetWpm: 27,
    targetKdph: 8000,
    minAccuracy: 95,
    scoringKind: 'ssc',
    passageWords: tokenize(`${SSC_PROSE_SECOND} ${SSC_PROSE_PASSAGE}`),
    labelKey: 'options.preset_ssc_dest',
    descKey: 'results.preset_desc_ssc_dest',
  },
  'ssc-deo': {
    id: 'ssc-deo',
    durationSeconds: 900,
    targetWpm: 50,
    targetKdph: 15000,
    minAccuracy: 95,
    scoringKind: 'ssc',
    passageWords: tokenize(`${SSC_DEO_PROSE} ${SSC_PROSE_SECOND}`),
    labelKey: 'options.preset_ssc_deo',
    descKey: 'results.preset_desc_ssc_deo',
  },
  'uk-admin': {
    id: 'uk-admin',
    durationSeconds: 180,
    targetWpm: 45,
    minAccuracy: 95,
    scoringKind: 'uk',
    passageWords: tokenize(UK_ADMIN_PROSE),
    labelKey: 'options.preset_uk_admin',
    descKey: 'results.preset_desc_uk_admin',
  },
  'uk-data-entry': {
    id: 'uk-data-entry',
    durationSeconds: 300,
    targetWpm: 60,
    targetKdph: 9000,
    minAccuracy: 95,
    scoringKind: 'uk',
    passageWords: tokenize(UK_DATA_ENTRY_PROSE),
    labelKey: 'options.preset_uk_data',
    descKey: 'results.preset_desc_uk_data',
  },
  'mobile-2m': {
    id: 'mobile-2m',
    durationSeconds: 120,
    targetWpm: 30,
    minAccuracy: 92,
    scoringKind: 'mobile',
    passageWords: tokenize(MOBILE_SHORT_WORDS),
    labelKey: 'options.preset_mobile_2m',
    descKey: 'results.preset_desc_mobile_2m',
  },
};

export function isExamPreset(value: string): value is PresetId {
  return Object.prototype.hasOwnProperty.call(EXAM_PRESETS, value);
}

export function buildPresetWordStream(presetId: PresetId, minWords: number = 240): string[] {
  const base = EXAM_PRESETS[presetId].passageWords;
  const out: string[] = [];
  while (out.length < minWords) {
    out.push(...base);
  }
  return out;
}

export interface PresetEvaluation {
  presetId: PresetId;
  scoringKind: 'ssc' | 'uk' | 'mobile';
  kdph: number;
  netWpm: number;
  accuracy: number;
  fullMistakes: number;
  halfMistakes: number;
  errorPercent: number;
  passed: boolean;
}

/**
 * Evaluates a completed run against SSC / UK / Mobile preset benchmarks.
 * Full mistakes track whole-word errors/omissions; half mistakes estimate
 * character-level punctuation, spacing, or single-letter slips.
 */
export function evaluatePresetResult(
  presetId: PresetId,
  opts: {
    netWpm: number;
    accuracy: number;
    totalKeystrokes: number;
    elapsedSeconds: number;
    missedWordsCount: number;
    incorrectChars: number;
  }
): PresetEvaluation {
  const preset = EXAM_PRESETS[presetId];
  const safeSecs = Math.max(opts.elapsedSeconds, 1);
  const kdph = Math.round((opts.totalKeystrokes / safeSecs) * 3600);
  const fullMistakes = Math.max(0, opts.missedWordsCount);
  const halfMistakes = Math.max(0, Math.round(Math.max(0, opts.incorrectChars - fullMistakes) * 0.5));
  const weightedErrors = fullMistakes + halfMistakes * 0.5;
  const approxWords = Math.max(1, opts.totalKeystrokes / 5);
  const errorPercent = Math.round((weightedErrors / approxWords) * 1000) / 10;

  const meetsSpeed = preset.targetKdph
    ? kdph >= preset.targetKdph || opts.netWpm >= preset.targetWpm
    : opts.netWpm >= preset.targetWpm;
  const meetsAccuracy = opts.accuracy >= preset.minAccuracy;

  return {
    presetId,
    scoringKind: preset.scoringKind,
    kdph,
    netWpm: opts.netWpm,
    accuracy: opts.accuracy,
    fullMistakes,
    halfMistakes,
    errorPercent,
    passed: meetsSpeed && meetsAccuracy,
  };
}

