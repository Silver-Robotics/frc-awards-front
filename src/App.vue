<template>
  <v-app :class="yearThemeClass">
    <!-- Navigation Drawer -->
    <v-navigation-drawer v-model="drawer" app>
      <v-list>
        <v-list-item
          v-for="item in allowedMenuItems"
          :key="item.key"
          :to="item.route"
        >
          <template v-slot:prepend>
            <v-icon :icon="item.icon" :color="drawerIconColor" />
          </template>
          <v-list-item-title class="menu-item-title">{{ item.name }}</v-list-item-title>
        </v-list-item>

        <v-list-item v-if="user" @click="doLogout">
          <template v-slot:prepend>
            <v-icon icon="mdi-logout" color="red" />
          </template>
          <v-list-item-title>{{ $t('app.logout') }}</v-list-item-title>
        </v-list-item>

        <div class="drawer-logo">
          <v-img v-if="event?.program == 'frc' || isBioBuzz" max-width="160" :src="drawerLogo" />
          <v-img v-else max-width="100" :src="require('./assets/logo_ftc.png')" />
        </div>
      </v-list>
    </v-navigation-drawer>

    <!-- App Bar -->
    <v-app-bar app :color="appBarColor" dark>
      <v-app-bar-nav-icon @click.stop="drawer = !drawer" />

      <v-toolbar-title v-if="event?.program == 'frc' || isBioBuzz">
        <v-img :src="appBarLogo" :alt="appBarLogoAlt" max-height="48" max-width="200" contain />
      </v-toolbar-title>
      <v-toolbar-title v-else>
        <v-img src="@/assets/logo_text_ftc.png" alt="FTC-Decode" max-height="40" max-width="300" contain />
      </v-toolbar-title>

      <v-combobox
        v-model="event"
        :items="events"
        item-title="text"
        item-value="value"
        :label="$t('app.selectEvent')"
        variant="solo-filled"
        class="combo-event"
        :bg-color="comboBgColor"
      />

      <v-spacer />

      <!-- Year selector -->
      <v-btn-toggle v-model="selectedYear" mandatory density="compact" class="year-toggle mr-2">
        <v-btn :value="2026" size="small">2026</v-btn>
        <v-btn :value="2027" size="small">2027</v-btn>
      </v-btn-toggle>

      <!-- Language switcher -->
      <v-btn-toggle v-model="currentLocale" mandatory density="compact" class="locale-toggle mr-2">
        <v-btn value="pt" size="small">PT</v-btn>
        <v-btn value="en" size="small">EN</v-btn>
        <v-btn value="es" size="small">ES</v-btn>
      </v-btn-toggle>
    </v-app-bar>

    <!-- Main Content -->
    <v-main>
      <router-view />
      <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="4000">
        {{ snackbarMessage }}
      </v-snackbar>
    </v-main>

    <!-- Footer -->
    <v-footer app :color="footerColor">
      <span class="white--text">{{ $t('app.copyright') }}</span>
      <v-img :src="footerLogo" :alt="footerLogoAlt" max-height="36" max-width="260" contain />
    </v-footer>
  </v-app>
</template>

<script setup>
import { ref, computed, watch, provide } from "vue";
import { storeToRefs } from "pinia";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useAuth0 } from "@auth0/auth0-vue";
import { useEventStore } from "@/stores/eventStore";
import { useSnackbar } from "@/composables/useSnackbar";
import { useApi } from "@/composables/useApi";
import { syncVeeValidateLocale } from "@/plugins/validation";

const { loginWithRedirect, user, isAuthenticated, logout } = useAuth0();
const { snackbar, snackbarMessage, snackbarColor } = useSnackbar();
const eventStore = useEventStore();
const { locale, t } = useI18n();
const { apiRequest } = useApi();

if (!isAuthenticated.value || !user.value) {
  loginWithRedirect();
}

// ── Locale switcher ──────────────────────────────────────────────────────────
const currentLocale = computed({
  get: () => locale.value,
  set: (val) => {
    locale.value = val;
    localStorage.setItem("locale", val);
    syncVeeValidateLocale(val);
  },
});

// ── Year selector + theme ────────────────────────────────────────────────────
const selectedYear = computed({
  get: () => eventStore.selectedYear,
  set: (val) => eventStore.setSelectedYear(val),
});

const isFrc      = computed(() => event.value?.program === 'frc');
// FTC 2027 = BioBuzz season (#EEE9A5 cream-yellow / #BBA13E gold / #000)
const isBioBuzz  = computed(() => isFTC.value && selectedYear.value === 2027);

const appBarColor = computed(() => {
  if (isBioBuzz.value)   return '#EEE9A5';           // BioBuzz cream
  if (!isFrc.value)      return '#92dbac';            // FTC 2026 placeholder
  return selectedYear.value === 2027 ? '#F7E326' : '#0083AE'; // FRC
});

const footerColor = computed(() => {
  if (isBioBuzz.value) return '#BBA13E';              // BioBuzz dark gold
  return selectedYear.value === 2027 ? '#007FBC' : '#1E5AA8';
});

const drawerIconColor = computed(() => {
  if (isBioBuzz.value) return '#BBA13E';              // BioBuzz dark gold
  return selectedYear.value === 2027 ? '#007FBC' : '#F7E326';
});

const comboBgColor = computed(() => {
  if (isBioBuzz.value)       return '#D9D47A';        // mid-tone BioBuzz yellow
  if (event.value?.program === 'frc') return '#BFDAE6';
  return '#ffcc80';
});

const appBarLogo = computed(() => {
  if (isBioBuzz.value) return require('./assets/logo_ftc_biobuzz_appbar.png');
  return selectedYear.value === 2027
    ? require('./assets/logo_canopy.png')
    : require('./assets/logo_text.png');
});
const appBarLogoAlt = computed(() =>
  isBioBuzz.value ? 'FTC BioBuzz' : selectedYear.value === 2027 ? 'FIRST Canopy' : 'FRC 2026'
);

const drawerLogo = computed(() => {
  if (isBioBuzz.value) return require('./assets/logo_ftc_biobuzz_vertical.png');
  return selectedYear.value === 2027
    ? require('./assets/logo_frc_biocore_vertical.png')
    : require('./assets/logo_frc.png');
});

const footerLogo = computed(() => {
  if (isBioBuzz.value) return require('./assets/logo_ftc_biobuzz_wordmark_white.png');
  return selectedYear.value === 2027
    ? require('./assets/logo_frc_biocore_wordmark_white.png')
    : require('./assets/first_age_logo.png');
});
const footerLogoAlt = computed(() =>
  isBioBuzz.value ? 'FTC BioBuzz' : selectedYear.value === 2027 ? 'FRC BioCore' : 'FRC Reefscape'
);

const yearThemeClass = computed(() => `year-${selectedYear.value}`);

// ── Nav drawer ───────────────────────────────────────────────────────────────
const drawer = ref(false);

// ── Auth / roles ─────────────────────────────────────────────────────────────
const roles = user.value?.["https://myapp.example.com/roles"] || [];
const isAdmin = roles.includes("admin");
const isJudge = roles.includes("judge");
const eventRoles = roles.filter((r) => r !== "admin" && r !== "judge");

// ── Events ───────────────────────────────────────────────────────────────────
const allParsedEvents = eventRoles.map((role) => {
  const [eventCode, program] = role.split("-");
  return { text: eventCode.toUpperCase(), value: eventCode, program: program || null };
});

// Fetch from the backend which of the user's event codes exist for the selected year,
// then filter the combobox to only show those.
const loadEventsForYear = async () => {
  if (!allParsedEvents.length) {
    eventStore.setAvailableEvents([]);
    return;
  }
  try {
    const codes = allParsedEvents.map((e) => e.value).join(",");
    const existingCodes = await apiRequest(
      `events/by-codes?codes=${encodeURIComponent(codes)}`,
      {},
      true
    );
    const lowerCodes = (existingCodes || []).map((c) => c.toLowerCase());
    const filtered = allParsedEvents.filter((e) =>
      lowerCodes.includes(e.value.toLowerCase())
    );
    eventStore.setAvailableEvents(filtered);
    // Clear selection if the current event doesn't exist in this year
    if (eventStore.selectedEvent && !filtered.find((e) => e.value === eventStore.selectedEvent?.value)) {
      eventStore.setSelectedEvent(null);
    }
  } catch {
    // On error (e.g. migration not yet applied): show existing events only for
    // the default year 2026; for other years show nothing so the combobox is
    // not misleading.
    eventStore.setAvailableEvents(
      eventStore.selectedYear === 2026 ? allParsedEvents : []
    );
    if (eventStore.selectedYear !== 2026) {
      eventStore.setSelectedEvent(null);
    }
  }
};

// Load on mount and whenever the year changes
loadEventsForYear();
watch(selectedYear, loadEventsForYear);

// Expose so child components (e.g. Dashboard) can trigger a refresh after
// creating a new event without a reactive counter causing loops.
provide("refreshEventList", loadEventsForYear);

const event = computed({
  get: () => eventStore.selectedEvent,
  set: (val) => eventStore.setSelectedEvent(val),
});

// ── Menu ─────────────────────────────────────────────────────────────────────
// `key` is used for role-based filtering and never changes with locale.
// `name` is the translated label shown in the UI.
const menuItems = computed(() => [
  { key: "login",        name: t("app.menu.login"),        icon: "mdi-login",                route: "/login" },
  { key: "dashboard",    name: t("app.menu.dashboard"),    icon: "mdi-view-dashboard-outline",route: "/dashboard" },
  { key: "addPhoto",     name: t("app.menu.addPhoto"),     icon: "mdi-camera",               route: "/adicionar-foto" },
  { key: "listTeams",    name: t("app.menu.listTeams"),    icon: "mdi-list-box-outline",     route: "/listTeams" },
  { key: "nominateTeam", name: t("app.menu.nominateTeam"), icon: "mdi-file-tree",            route: "/nominateTeam" },
  { key: "nonNominated", name: t("app.menu.nonNominated"), icon: "mdi-clipboard",            route: "/non-nominated" },
  { key: "visits",       name: t("app.menu.visits"),       icon: "mdi-door-open",            route: "/visits" },
  { key: "awards",       name: t("app.menu.awards"),       icon: "mdi-trophy-award",         route: "/awards" },
  { key: "day2",         name: t("app.menu.day2"),         icon: "mdi-calendar-clock",       route: "/day2" },
  { key: "scripts",      name: t("app.menu.scripts"),      icon: "mdi-script-text-outline",        route: "/scripts" },
  { key: "impactView",      name: t("app.menu.impactView"),      icon: "mdi-calendar-account-outline",  route: "/impact-schedule" },
  { key: "leadershipView",  name: t("app.menu.leadershipView"),  icon: "mdi-account-star-outline",      route: "/leadership-schedule" },
  { key: "ftcLeadershipView", name: "FIRST Leadership Award",    icon: "mdi-account-star",              route: "/ftc-leadership" },
]);

const adminOnlyKeys = new Set(["dashboard"]);
const frcOnlyKeys   = new Set(["impactView", "leadershipView"]);
const ftcOnlyKeys   = new Set(["ftcLeadershipView"]);

const isFTC = computed(() => eventStore.selectedEvent?.program === "ftc");

const allowedMenuItems = computed(() => {
  if (!isAuthenticated.value || !user.value) {
    return menuItems.value.filter((item) => item.key === "login");
  }
  return menuItems.value.filter((item) => {
    if (item.key === "login") return false;
    if (adminOnlyKeys.has(item.key)) return isAdmin;
    if (frcOnlyKeys.has(item.key) && isFTC.value) return false;
    if (ftcOnlyKeys.has(item.key) && !isFTC.value) return false;
    return true;
  });
});

// ── Logout ───────────────────────────────────────────────────────────────────
const doLogout = () => {
  logout({ logoutParams: { returnTo: window.location.origin } });
};

const { availableEvents: events } = storeToRefs(eventStore);
</script>

<style scoped>
.drawer-logo {
  display: flex;
  justify-content: center;
  padding-top: 2rem;
}

.menu-item-title {
  white-space: normal !important;
  line-height: 1.3;
  overflow: visible !important;
}

.combo-event {
  margin-top: 1.4rem;
}

.locale-toggle,
.year-toggle {
  border-radius: 6px;
}
</style>
