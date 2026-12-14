// Award lists by pair type — mirrors the FIRST Championship Excel tool.
// All MCI pairs evaluate every machine award; all TA pairs evaluate every team award.

export const MCI_AWARDS = [
  'Autonomous',
  'Innovation in Control',
  'Excellence in Engineering',
  'Creativity',
  'Industrial Design',
  'Quality',
]

export const TA_AWARDS = [
  'Imagery',
  'Sustainability',
  'Gracious Professionalism',
  'Engineering Inspiration',
  'Team Spirit',
  'Rising All Star',
  'Rookie All Star',
  'Judges',
]

// Default Day-2 group assignments — roughly balanced workload.
// MCI pairs use groups A and B; TA pairs use groups C and D.
export const MCI_DEFAULTS = {
  'Autonomous':                  'A',
  'Innovation in Control':       'A',
  'Excellence in Engineering':   'A',
  'Creativity':                  'B',
  'Industrial Design':           'B',
  'Quality':                     'B',
}

export const TA_DEFAULTS = {
  'Imagery':                  'C',
  'Sustainability':             'C',
  'Gracious Professionalism':  'C',
  'Engineering Inspiration':   'C',
  'Team Spirit':               'D',
  'Rising All Star':           'D',
  'Rookie All Star':           'D',
  'Judges':                    'D',
}

export const AWARDS_BY_TYPE = { mci: MCI_AWARDS, ta: TA_AWARDS }

// Day-2 role letters per pair type
export const ROLES_BY_TYPE = { mci: ['A', 'B'], ta: ['C', 'D'] }

// ── FTC BioBuzz award definitions ─────────────────────────────────────────────
export const FTC_MCI_AWARDS   = ['Innovate Award', 'Design Award', 'Control Award'];
export const FTC_TA_AWARDS    = ['Connect Award', 'Reach Award', 'Sustain Award'];
export const FTC_THINK_AWARD  = 'Think Award';
export const FTC_INSPIRE_AWARD = 'Inspire Award';
export const FTC_JUDGES_CHOICE = "Judges' Choice Award";

// Ceremony order (last → first announced, so the most prestigious is last)
export const FTC_ALL_AWARDS = [
  FTC_INSPIRE_AWARD,
  FTC_THINK_AWARD,
  'Connect Award',
  'Sustain Award',
  'Innovate Award',
  'Control Award',
  'Reach Award',
  'Design Award',
  FTC_JUDGES_CHOICE,
];

/**
 * Returns the award type key for a given FTC award name.
 * Used to look up max placements from Table 6-1 of the Competition Manual.
 */
export function awardTypeForFTC(awardName) {
  if (awardName === FTC_INSPIRE_AWARD)  return 'inspire';
  if (awardName === FTC_THINK_AWARD)    return 'think';
  if (FTC_MCI_AWARDS.includes(awardName)) return 'mci';
  if (FTC_TA_AWARDS.includes(awardName))  return 'ta';
  return 'other';
}

/**
 * Max placements (1st/2nd/3rd) for a given award type and checked-in team count.
 * Based on Table 6-1 of the FTC BioBuzz Competition Manual TU13.
 */
export function maxPlacementsForAward(awardType, teamCount) {
  if (teamCount < 4)  return 0;
  if (teamCount <= 10) return 1;
  if (teamCount <= 20) {
    return awardType === 'inspire' ? 2 : 1;
  }
  if (teamCount <= 40) {
    if (awardType === 'inspire') return 3;
    return 2;
  }
  // 41-64 teams
  return 3;
}
