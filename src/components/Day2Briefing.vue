<template>
  <v-container>

    <div class="d-flex align-center mb-6" style="gap: 10px">
      <v-icon icon="mdi-calendar-clock" color="#007FBC" size="28" />
      <h1 class="text-h5 font-weight-bold">{{ $t('day2Briefing.title') }}</h1>
      <v-spacer />
      <v-btn
        prepend-icon="mdi-refresh"
        variant="text"
        color="#007FBC"
        size="small"
        :loading="loading"
        @click="reload"
      >
        {{ $t('day2Briefing.reload') }}
      </v-btn>
      <v-btn
        v-if="!isFTC && groups.length > 0"
        prepend-icon="mdi-file-pdf-box"
        variant="tonal"
        color="#007FBC"
        size="small"
        :loading="generatingPdf"
        @click="downloadPdf"
      >
        {{ $t('day2Briefing.downloadPdf') }}
      </v-btn>
    </div>

    <!-- Loading -->
    <v-row v-if="loading">
      <v-col v-for="n in 2" :key="n" cols="12" md="6">
        <v-skeleton-loader type="card" elevation="1" />
      </v-col>
    </v-row>

    <!-- FTC: award-by-award nominations list (Think Award highlighted separately) -->
    <template v-else-if="isFTC">
      <v-alert
        v-if="groupedAwards.length === 0"
        type="info"
        variant="tonal"
        icon="mdi-information-outline"
      >
        {{ $t('day2Briefing.notConfigured') }}
      </v-alert>

      <template v-else>

        <!-- Award intersection filter -->
        <v-card variant="outlined" class="mb-4 pa-3">
          <div class="d-flex align-center mb-2" style="gap:8px">
            <v-icon icon="mdi-filter-outline" size="16" color="grey-darken-1" />
            <span class="text-caption font-weight-medium text-grey-darken-1" style="text-transform:uppercase;letter-spacing:.06em">
              Destaque por prêmios em comum
            </span>
            <v-chip
              v-if="selectedAwards.length > 0"
              size="x-small"
              variant="tonal"
              color="warning"
              prepend-icon="mdi-close"
              style="cursor:pointer"
              @click="clearAwardFilter"
            >
              Limpar ({{ selectedAwards.length }})
            </v-chip>
          </div>
          <div class="d-flex flex-wrap" style="gap:6px">
            <v-chip
              v-for="award in allFtcAwardNames"
              :key="award"
              size="small"
              :variant="isSelected(award) ? 'flat' : 'tonal'"
              :color="ftcChipColor(award)"
              label
              style="cursor:pointer"
              @click="toggleAwardFilter(award)"
            >
              <v-icon v-if="isSelected(award)" start icon="mdi-check" size="13" />
              {{ award }}
            </v-chip>
          </div>
          <div v-if="selectedAwards.length >= 2" class="mt-2 text-caption text-medium-emphasis">
            <v-icon icon="mdi-star" size="13" color="warning" class="mr-1" />
            Times indicados em <strong>todos</strong> os prêmios selecionados ficam destacados
          </div>
        </v-card>

        <!-- Think Award — documentation/portfolio, distinct highlight -->
        <div v-if="thinkAward" class="mb-4">
          <div class="ftc-section-label mb-2">
            <v-icon icon="mdi-lightbulb-on-outline" size="16" color="#1565C0" class="mr-1" />
            Think Award — Portfólio de Engenharia
          </div>
          <v-card elevation="3" class="think-award-card" :class="cardHighlightClass('Think Award')">
            <v-card-title class="d-flex align-center py-3 px-4 header-think" style="gap:8px">
              <v-icon icon="mdi-lightbulb-on-outline" size="18" color="#1565C0" />
              <span class="text-subtitle-2 font-weight-bold">Think Award</span>
              <v-spacer />
              <v-chip size="x-small" color="#1565C0" variant="flat" style="color:#fff">
                {{ thinkAward.teams.length }}
              </v-chip>
            </v-card-title>
            <v-divider />
            <v-card-text class="pt-2 pb-3">
              <div v-if="thinkAward.teams.length === 0" class="text-caption text-disabled">
                {{ $t('day2Briefing.noNominations') }}
              </div>
              <div
                v-for="(team, idx) in thinkAward.teams"
                :key="team.Teams_idTeams"
                class="team-row mb-1"
                :class="ftcTeamHighlightClass(team, 'Think Award')"
                :style="ftcTeamBg(team, 'Think Award') ? { backgroundColor: ftcTeamBg(team, 'Think Award') } : {}"
              >
                <span class="text-caption text-medium-emphasis mr-1" style="min-width:18px">{{ idx + 1 }}.</span>
                <strong class="team-number">{{ team.teamNumber }}</strong>
                <span class="text-medium-emphasis ml-1 team-name-text">{{ team.teamName }}</span>
              </div>
            </v-card-text>
          </v-card>
        </div>

        <!-- MCI + TA awards -->
        <div class="ftc-section-label mb-2">
          <v-icon icon="mdi-trophy-outline" size="16" color="#BBA13E" class="mr-1" />
          Prêmios de Julgamento (MCI &amp; AE)
        </div>
        <v-row dense>
          <v-col
            v-for="award in nonThinkAwards"
            :key="award.name"
            cols="12" sm="6" md="4"
          >
            <v-card elevation="2" class="mb-3 h-100" :class="cardHighlightClass(award.name)">
              <v-card-title class="d-flex align-center py-3 px-4 header-ftc" style="gap:8px">
                <v-icon icon="mdi-trophy-outline" size="18" color="#BBA13E" />
                <span class="text-subtitle-2 font-weight-bold">{{ award.name }}</span>
                <v-spacer />
                <v-chip size="x-small" color="#BBA13E" variant="flat" style="color:#fff">
                  {{ award.teams.length }}
                </v-chip>
              </v-card-title>
              <v-divider />
              <v-card-text class="pt-2 pb-3">
                <div v-if="award.teams.length === 0" class="text-caption text-disabled">
                  {{ $t('day2Briefing.noNominations') }}
                </div>
                <div
                  v-for="(team, idx) in award.teams"
                  :key="team.Teams_idTeams"
                  class="team-row mb-1"
                  :class="ftcTeamHighlightClass(team, award.name)"
                  :style="ftcTeamBg(team, award.name) ? { backgroundColor: ftcTeamBg(team, award.name) } : {}"
                >
                  <span class="text-caption text-medium-emphasis mr-1" style="min-width:18px">{{ idx + 1 }}.</span>
                  <strong class="team-number">{{ team.teamNumber }}</strong>
                  <span class="text-medium-emphasis ml-1 team-name-text">{{ team.teamName }}</span>
                </div>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </template>
    </template>

    <!-- FRC: No pairs configured -->
    <v-alert
      v-else-if="groups.length === 0"
      type="info"
      variant="tonal"
      icon="mdi-information-outline"
    >
      {{ $t('day2Briefing.notConfigured') }}
    </v-alert>

    <!-- FRC: Groups -->
    <div v-else>
      <v-row>
        <v-col
          v-for="group in groups"
          :key="group.letter"
          cols="12"
          md="6"
        >
          <v-card elevation="2" class="mb-4 h-100">

            <!-- Group header -->
            <v-card-title
              class="d-flex align-center flex-wrap py-3 px-4"
              :class="groupHeaderClass(group.letter)"
              style="gap: 8px"
            >
              <v-chip
                :color="groupChipColor(group.letter)"
                size="small"
                label
                variant="flat"
              >
                {{ $t('day2Briefing.group') }} {{ group.letter }}
              </v-chip>

              <span class="text-subtitle-1 font-weight-bold">
                {{ group.pairType === 'mci'
                    ? $t('day2Briefing.machineAwards')
                    : $t('day2Briefing.teamAwards') }}
              </span>

              <v-spacer />

              <!-- Award + team count summary chips -->
              <div class="d-flex" style="gap: 6px">
                <v-tooltip :text="$t('day2Briefing.awardsTooltip')" location="bottom">
                  <template #activator="{ props }">
                    <v-chip v-bind="props" size="small" variant="outlined" color="white">
                      <v-icon start icon="mdi-trophy-outline" size="14" />
                      {{ group.awardData.length }}
                    </v-chip>
                  </template>
                </v-tooltip>

                <v-tooltip :text="$t('day2Briefing.teamsTooltip')" location="bottom">
                  <template #activator="{ props }">
                    <v-chip
                      v-bind="props"
                      size="small"
                      :color="group.uniqueTeamCount > 0 ? 'warning' : 'white'"
                      :variant="group.uniqueTeamCount > 0 ? 'flat' : 'outlined'"
                    >
                      <v-icon start icon="mdi-robot" size="14" />
                      <strong>{{ group.uniqueTeamCount }}</strong>
                    </v-chip>
                  </template>
                </v-tooltip>
              </div>
            </v-card-title>

            <v-divider />

            <v-card-text class="pt-3">

              <!-- Judges in this group -->
              <div class="mb-4">
                <div class="section-label mb-2">
                  <v-icon icon="mdi-account-supervisor" size="14" class="mr-1" />
                  {{ $t('day2Briefing.judges') }}
                </div>
                <div class="d-flex flex-wrap" style="gap: 6px">
                  <v-chip
                    v-for="judge in group.judges"
                    :key="judge.name"
                    size="small"
                    :color="groupChipColor(group.letter)"
                    variant="tonal"
                    :prepend-icon="'mdi-account'"
                  >
                    {{ judge.name }}
                    <span class="ml-1 text-caption">({{ judge.pair }})</span>
                  </v-chip>
                  <span v-if="group.judges.length === 0" class="text-caption text-disabled">
                    {{ $t('day2Briefing.noJudgesAssigned') }}
                  </span>
                </div>
              </div>

              <!-- Awards + nominated teams -->
              <div
                v-for="award in group.awardData"
                :key="award.name"
                class="award-block mb-4"
              >
                <div class="d-flex align-center mb-1">
                  <span class="font-weight-semibold award-name">{{ award.name }}</span>
                </div>

                <div v-if="award.teams.length > 0" class="pl-1">
                  <div
                    v-for="team in award.teams"
                    :key="team.Teams_idTeams"
                    class="team-entry"
                    :class="{ 'team-multi-award': group.teamAwardCounts[team.Teams_idTeams] > 1 }"
                  >
                    <!-- Main row -->
                    <div
                      class="team-row"
                      :class="{ 'team-row-clickable': team.nominations.some(n => n.motive) }"
                      @click="team.nominations.some(n => n.motive) && toggleExpand(`${award.name}:${team.Teams_idTeams}`)"
                    >
                      <v-icon icon="mdi-pound" size="13" class="mr-1 text-medium-emphasis" />
                      <strong class="team-number">{{ team.teamNumber }}</strong>
                      <span class="text-medium-emphasis ml-1 team-name-text">{{ team.teamName }}</span>
                      <div class="ml-auto d-flex align-center" style="gap: 4px">
                        <v-chip
                          v-if="group.teamAwardCounts[team.Teams_idTeams] > 1"
                          size="x-small"
                          color="warning"
                          variant="flat"
                        >
                          <v-icon start icon="mdi-link-variant" size="11" />
                          {{ group.teamAwardCounts[team.Teams_idTeams] }} {{ $t('day2Briefing.awards') }}
                        </v-chip>
                        <v-icon
                          v-if="team.nominations.some(n => n.motive)"
                          icon="mdi-chevron-down"
                          size="15"
                          class="expand-chevron"
                          :style="{ transform: isExpanded(`${award.name}:${team.Teams_idTeams}`) ? 'rotate(180deg)' : 'rotate(0deg)' }"
                        />
                      </div>
                    </div>

                    <!-- Nomination details (expandable) -->
                    <v-expand-transition>
                      <div
                        v-if="isExpanded(`${award.name}:${team.Teams_idTeams}`)"
                        class="team-motives"
                      >
                        <div
                          v-for="(nom, idx) in team.nominations.filter(n => n.motive)"
                          :key="idx"
                          class="nomination-item"
                        >
                          <span class="nomination-text">{{ nom.motive }}</span>
                          <span v-if="nom.judge" class="nomination-judge"> — {{ nom.judge }}</span>
                        </div>
                      </div>
                    </v-expand-transition>
                  </div>
                </div>

                <div v-else class="text-caption text-disabled pl-1">
                  {{ $t('day2Briefing.noNominations') }}
                </div>
              </div>

              <!-- No awards assigned to this group -->
              <div v-if="group.awardData.length === 0" class="text-caption text-disabled">
                {{ $t('day2Briefing.noAwardsAssigned') }}
              </div>

            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </div>

  </v-container>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { usePairs } from "@/composables/usePairs";
import { useAwardGroups } from "@/composables/useAwardGroups";
import { useAwards } from "@/composables/useAwards";
import { useBriefingPdf } from "@/composables/useBriefingPdf";
import { useEventStore } from "@/stores/eventStore";
import { MCI_AWARDS, TA_AWARDS, FTC_ALL_AWARDS } from "@/constants/awards";

const eventStore = useEventStore();
const isFTC = computed(() => eventStore.selectedEvent?.program === "ftc");

const thinkAward    = computed(() => groupedAwards.value.find(a => a.name === 'Think Award') ?? null);
const nonThinkAwards = computed(() => {
  const awards = groupedAwards.value.filter(a => a.name !== 'Think Award' && a.name !== 'Inspire Award');
  if (selectedAwards.value.length === 0) return awards;
  // Selected awards first, then the rest (each group preserves ceremony order internally)
  const selected = awards.filter(a => isSelected(a.name));
  const rest     = awards.filter(a => !isSelected(a.name));
  return [...selected, ...rest];
});

const placementIcon = (p) => ({ 1: '🥇', 2: '🥈', 3: '🥉' }[p] ?? '');

const { t } = useI18n();
const { pairs, loading: pairsLoading, refresh: reloadPairs } = usePairs();
const { getGroup, loading: groupsLoading, refresh: reloadGroups } = useAwardGroups();
const { groupedAwards, loading: awardsLoading, refresh: reloadAwards } = useAwards();
const { generate: generatePdf } = useBriefingPdf();

const loading = computed(() =>
  isFTC.value
    ? awardsLoading.value
    : pairsLoading.value || groupsLoading.value || awardsLoading.value
);

const reload = () => {
  reloadPairs();
  reloadGroups();
  reloadAwards();
};

// ── PDF download ──────────────────────────────────────────────────────────────
const generatingPdf = ref(false);

const downloadPdf = async () => {
  generatingPdf.value = true;
  try {
    // Small tick so the loading spinner renders before the sync PDF work blocks the thread
    await new Promise((r) => setTimeout(r, 30));
    generatePdf(groups.value);
  } finally {
    generatingPdf.value = false;
  }
};

// ── Helper: unique teams for an award (one entry per team, all nominations) ───
// The `nominated` flag is irrelevant here — the Briefing shows every team any
// judge submitted.  Removing a team from Day-2 consideration means deleting the
// nomination entirely, not flipping the nominated flag.
// Deduplication by Teams_idTeams handles the case where multiple pairs nominated
// the same team for the same award.
const teamsForAward = (awardName) => {
  const found = groupedAwards.value.find((g) => g.name === awardName);
  const allRows = found?.teams ?? [];
  // Deduplicate by team, but collect every nomination so judges see all motives
  const byId = new Map();
  for (const row of allRows) {
    if (!byId.has(row.Teams_idTeams)) {
      byId.set(row.Teams_idTeams, {
        ...row,
        nominations: [{ motive: row.motive, judge: row.judge }],
      });
    } else {
      byId.get(row.Teams_idTeams).nominations.push({ motive: row.motive, judge: row.judge });
    }
  }
  return Array.from(byId.values());
};

// ── Expand/collapse nomination details ───────────────────────────────────────
// Key format: "<awardName>:<Teams_idTeams>"
const expanded = reactive(new Set());
const toggleExpand = (key) => {
  if (expanded.has(key)) expanded.delete(key);
  else expanded.add(key);
};
const isExpanded = (key) => expanded.has(key);

// ── Color helpers ─────────────────────────────────────────────────────────────
const groupChipColor = (letter) => {
  if (letter === 'A') return 'primary';
  if (letter === 'B') return 'indigo';
  if (letter === 'C') return 'success';
  if (letter === 'D') return 'teal';
  return 'grey';
};

const groupHeaderClass = (letter) => {
  if (letter === 'A' || letter === 'B') return 'header-mci';
  if (letter === 'C' || letter === 'D') return 'header-ta';
  return '';
};

// ── Build group data ──────────────────────────────────────────────────────────
const buildGroup = (letter, pairType) => {
  const typedPairs = pairs.value.filter((p) => p.type === pairType);
  if (typedPairs.length === 0) return null;

  // Judges whose role matches this group letter, with their pair number
  const judges = typedPairs.flatMap((p, pIdx) =>
    p.judges
      .filter((j) => j.role === letter)
      .map((j) => ({
        name: j.judgeName,
        pair: `${pairType.toUpperCase()} ${pIdx + 1}`,
      }))
  );

  // Awards assigned to this group with their unique nominated teams
  const typeAwards = pairType === 'mci' ? MCI_AWARDS : TA_AWARDS;
  const awardData = typeAwards
    .filter((a) => getGroup(pairType, a) === letter)
    .map((name) => ({ name, teams: teamsForAward(name) }));

  // Unique team count across all awards in this group (all nominations, deduped)
  const uniqueTeamIds = new Set(
    awardData.flatMap((a) => a.teams.map((t) => t.Teams_idTeams))
  );

  // Teams nominated for more than one award within this group need only one visit
  const teamAwardCounts = {};
  for (const a of awardData) {
    for (const t of a.teams) {
      teamAwardCounts[t.Teams_idTeams] = (teamAwardCounts[t.Teams_idTeams] ?? 0) + 1;
    }
  }

  return {
    letter,
    pairType,
    judges,
    awardData,
    uniqueTeamCount: uniqueTeamIds.size,
    teamAwardCounts,
  };
};

// ── Award intersection highlight filter (FTC only) ────────────────────────────
const storageKey = computed(() =>
  `ftc-award-highlight-${eventStore.selectedEvent?.value ?? "default"}-${eventStore.selectedYear ?? ""}`
);
const selectedAwards = ref([]);

watch(storageKey, (key) => {
  try {
    const saved = localStorage.getItem(key);
    selectedAwards.value = saved ? JSON.parse(saved) : [];
  } catch {
    selectedAwards.value = [];
  }
}, { immediate: true });

const saveFilter = () => localStorage.setItem(storageKey.value, JSON.stringify(selectedAwards.value));

const isSelected = (award) => selectedAwards.value.includes(award);

const toggleAwardFilter = (award) => {
  const idx = selectedAwards.value.indexOf(award);
  if (idx >= 0) selectedAwards.value.splice(idx, 1);
  else selectedAwards.value.push(award);
  saveFilter();
};

const clearAwardFilter = () => {
  selectedAwards.value = [];
  localStorage.removeItem(storageKey.value);
};

// Award filter chips — ceremony order, exclude Inspire (handled separately above)
const allFtcAwardNames = computed(() => {
  const present = new Set(groupedAwards.value.map((g) => g.name));
  return FTC_ALL_AWARDS.filter((a) => present.has(a) && a !== 'Inspire Award');
});

const FTC_CHIP_COLORS = {
  "Think Award": "blue", "Innovate Award": "orange", "Design Award": "pink",
  "Motivate Award": "green", "Control Award": "indigo", "Connect Award": "cyan",
  "Reach Award": "teal", "Sustain Award": "deep-purple", "Judges Award": "grey",
};
const ftcChipColor = (name) => FTC_CHIP_COLORS[name] ?? "primary";

// teamsInAward: set of Teams_idTeams for a given award name
const teamsInAward = computed(() => {
  const map = new Map();
  for (const g of groupedAwards.value) {
    map.set(g.name, new Set(g.teams.map((t) => t.Teams_idTeams)));
  }
  return map;
});

// Card-level: dim cards NOT in the selection when 1+ selected
const cardHighlightClass = (awardName) => {
  if (selectedAwards.value.length === 0) return "";
  return isSelected(awardName) ? "" : "card-dimmed";
};

// How many of the selected awards (besides currentAwardName) also contain this team
const matchCount = (team, currentAwardName) => {
  if (selectedAwards.value.length < 2) return 0;
  return selectedAwards.value.filter((a) => {
    if (a === currentAwardName) return false;
    return (teamsInAward.value.get(a) ?? new Set()).has(team.Teams_idTeams);
  }).length;
};

// Palette for partial-match combos — each distinct combo gets its own color
const PARTIAL_PALETTE = [
  'rgba(76,  175, 80,  0.20)', // green
  'rgba(156,  39, 176, 0.18)', // purple
  'rgba(255, 152,  0,  0.20)', // orange
  'rgba(0,   188, 212, 0.18)', // cyan
  'rgba(233,  30,  99, 0.18)', // pink
  'rgba(121,  85,  72, 0.18)', // brown
];

const _hash = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
  return h;
};

// Sorted list of ALL selected awards the team appears in (unique key per combo)
const teamComboKey = (team, currentAwardName) =>
  selectedAwards.value
    .filter((a) => a === currentAwardName || (teamsInAward.value.get(a) ?? new Set()).has(team.Teams_idTeams))
    .sort()
    .join('|');

// Background color for a team row — null means no highlight (default look)
const ftcTeamBg = (team, awardName) => {
  if (!isSelected(awardName)) return null;
  const count = matchCount(team, awardName);
  if (count === 0) return null;                                    // only in this card → normal
  if (count === selectedAwards.value.length - 1)
    return 'rgba(255, 193, 7, 0.22)';                             // all selected → amber
  const key = teamComboKey(team, awardName);
  return PARTIAL_PALETTE[_hash(key) % PARTIAL_PALETTE.length];   // partial → combo color
};

// CSS class only controls font-weight (bg comes from inline style)
const ftcTeamHighlightClass = (team, awardName) => {
  if (selectedAwards.value.length < 2 || !isSelected(awardName)) return "";
  const count = matchCount(team, awardName);
  if (count === 0) return "";
  return count === selectedAwards.value.length - 1 ? "team-match-full" : "team-match-partial";
};

const groups = computed(() => {
  const candidates = [
    buildGroup('A', 'mci'),
    buildGroup('B', 'mci'),
    buildGroup('C', 'ta'),
    buildGroup('D', 'ta'),
  ];
  return candidates.filter(Boolean);
});
</script>

<style scoped>
.header-mci { background-color: #BBDEFB; }
.header-ta  { background-color: #C8E6C9; }
.header-ftc  { background-color: #F9F5D7; }
.header-think { background-color: #E3F2FD; }

.think-award-card { border: 2px solid #1565C0; }

.ftc-section-label {
  display: flex;
  align-items: center;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(0,0,0,0.6);
}

.section-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #607d8b;
  display: flex;
  align-items: center;
}

.award-block {
  border-left: 3px solid #e0e0e0;
  padding-left: 10px;
}

.award-name {
  font-size: 0.9rem;
}

.team-entry {
  border-radius: 4px;
  margin-bottom: 1px;
}

.team-multi-award {
  background-color: rgba(255, 179, 0, 0.15);
}

.team-row {
  display: flex;
  align-items: center;
  padding: 2px 4px;
  font-size: 0.83rem;
  border-radius: 4px;
}

.team-row-clickable {
  cursor: pointer;
}

.team-row-clickable:hover {
  background-color: rgba(0, 0, 0, 0.04);
}

.expand-chevron {
  transition: transform 0.22s ease;
  opacity: 0.4;
  flex-shrink: 0;
}

.team-motives {
  padding: 4px 8px 6px 26px;
  margin: 0 4px 3px 16px;
  border-left: 2px solid rgba(0, 0, 0, 0.08);
}

.nomination-item {
  line-height: 1.45;
  margin-bottom: 2px;
}

.nomination-text {
  font-style: italic;
  font-size: 0.78rem;
  color: rgba(0, 0, 0, 0.6);
}

.nomination-judge {
  font-size: 0.75rem;
  color: rgba(0, 0, 0, 0.38);
  font-weight: 500;
}

.team-number {
  font-size: 0.83rem;
  min-width: 38px;
}

.team-name-text {
  font-size: 0.83rem;
}

.font-weight-semibold { font-weight: 600; }

.team-match-full {
  border-radius: 4px;
  font-weight: 700;
}

.team-match-partial {
  border-radius: 4px;
  font-weight: 500;
}

.card-dimmed {
  opacity: 0.25;
  pointer-events: none;
}
</style>
