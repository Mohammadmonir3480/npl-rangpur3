export type Lang = "en" | "bn";

export interface Dictionary {
  appName: string;
  subtitle: string;
  nav: {
    home: string;
    matches: string;
    table: string;
    stats: string;
    teams: string;
    admin: string;
  };
  home: {
    upNext: string;
    progress: string;
    matchesCompleted: string;
    format: string;
    perInnings: string;
    playoffRule: string;
    advancePlayoffs: string;
    qualified: string;
    raceOpen: string;
    latestResult: string;
    allMatches: string;
    viewScorecard: string;
    playerOfMatch: string;
    fullTable: string;
    pointsTable: string;
    liveScorer: string;
    shareStandings: string;
    playoffRace: string;
  };
  matches: {
    schedule: string;
    title: string;
    subtitle: string;
    all: string;
    completed: string;
    upcoming: string;
    final: string;
    next: string;
    playoff: string;
    grandFinal: string;
    scorecard: string;
    share: string;
  };
  table: {
    eyebrow: string;
    title: string;
    subtitle: string;
    officialStandings: string;
    playoffZone: string;
    qualified: string;
    playoffCutoff: string;
    nrrBreakdown: string;
    runsOversFor: string;
    runsOversAgst: string;
    ruleTitle: string;
    shareTable: string;
    playoffBracket: string;
  };
  stats: {
    eyebrow: string;
    title: string;
    subtitle: string;
    orangeCap: string;
    purpleCap: string;
    motm: string;
    records: string;
    runs: string;
    wickets: string;
    awards: string;
    allTeams: string;
    partialNote: string;
  };
  teams: {
    eyebrow: string;
    title: string;
    subtitle: string;
    playersRegistered: string;
    officialSquad: string;
    captain: string;
    h2h: string;
  };
  admin: {
    eyebrow: string;
    title: string;
    subtitle: string;
    liveScorerTab: string;
    editMatchTab: string;
    dataToolsTab: string;
    saveResult: string;
    savedToast: string;
    exportJson: string;
    importJson: string;
    resetData: string;
  };
  common: {
    copied: string;
    close: string;
    winner: string;
  };
}

export const DICTIONARY: Record<Lang, Dictionary> = {
  en: {
    appName: "Nourish Premier League",
    subtitle: "Rangpur-3 • Play. Bond. Celebrate.",
    nav: {
      home: "Home",
      matches: "Matches",
      table: "Table",
      stats: "Stats",
      teams: "Teams",
      admin: "Scorer",
    },
    home: {
      upNext: "Up Next",
      progress: "Progress",
      matchesCompleted: "Matches Completed",
      format: "Format",
      perInnings: "Per Innings (72 balls)",
      playoffRule: "Playoff Rule",
      advancePlayoffs: "Advance to Playoffs",
      qualified: "Qualified",
      raceOpen: "Race wide open",
      latestResult: "Latest Result",
      allMatches: "All Matches",
      viewScorecard: "View Full Scorecard",
      playerOfMatch: "Man of the Match",
      fullTable: "Full Table",
      pointsTable: "Points Table",
      liveScorer: "Open Live Scorer",
      shareStandings: "Share Table",
      playoffRace: "Playoff Race",
    },
    matches: {
      schedule: "Schedule",
      title: "Fixtures & Results",
      subtitle: "Tap any completed match for full scorecard",
      all: "All",
      completed: "Completed",
      upcoming: "Upcoming",
      final: "Final",
      next: "Next",
      playoff: "Playoff",
      grandFinal: "Grand Final",
      scorecard: "Scorecard",
      share: "Share",
    },
    table: {
      eyebrow: "Auto-Calculated Live",
      title: "Points Table & NRR",
      subtitle: "Computed dynamically from verified league results",
      officialStandings: "Official Standings",
      playoffZone: "Playoff Zone",
      qualified: "Qualified",
      playoffCutoff: "Playoff Cutoff",
      nrrBreakdown: "Net Run Rate Breakdown",
      runsOversFor: "Runs / Overs For",
      runsOversAgst: "Runs / Overs Agst",
      ruleTitle: "Official Cricket NRR Rule",
      shareTable: "Share Table",
      playoffBracket: "Playoff Scenario",
    },
    stats: {
      eyebrow: "Season Analytics",
      title: "Stats & Leaderboards",
      subtitle: "Auto-calculated from all recorded match scorecards",
      orangeCap: "Top Scorers",
      purpleCap: "Top Wicket Takers",
      motm: "Man of the Match",
      records: "Tournament Records",
      runs: "Runs",
      wickets: "Wkts",
      awards: "Awards",
      allTeams: "All Teams",
      partialNote:
        "Leaderboards aggregate all individual figures recorded in completed match scorecards (including your live-scored updates).",
    },
    teams: {
      eyebrow: "Franchises",
      title: "Teams & Squads",
      subtitle: "Official verified player rosters",
      playersRegistered: "Players Registered",
      officialSquad: "Official Squad Roster",
      captain: "Captain",
      h2h: "Head-to-Head",
    },
    admin: {
      eyebrow: "Match Center",
      title: "Live Scorer & Admin",
      subtitle: "Ball-by-ball scoring, quick result editor, and JSON backup",
      liveScorerTab: "Live Scorer",
      editMatchTab: "Edit Match",
      dataToolsTab: "Data & Backup",
      saveResult: "Save Result to Table",
      savedToast: "Match saved! Standings & Stats updated.",
      exportJson: "Export JSON",
      importJson: "Import JSON",
      resetData: "Reset to Default",
    },
    common: {
      copied: "Copied to clipboard!",
      close: "Close",
      winner: "Winner",
    },
  },
  bn: {
    appName: "নারিশ প্রিমিয়ার লিগ",
    subtitle: "রংপুর-৩ • খেলুন। বন্ধন। উদযাপন।",
    nav: {
      home: "হোম",
      matches: "ম্যাচ",
      table: "টেবিল",
      stats: "পরিসংখ্যান",
      teams: "দল",
      admin: "স্কোরার",
    },
    home: {
      upNext: "পরবর্তী ম্যাচ",
      progress: "অগ্রগতি",
      matchesCompleted: "সম্পন্ন ম্যাচ",
      format: "ফরম্যাট",
      perInnings: "প্রতি ইনিংস (৭২ বল)",
      playoffRule: "প্লে-অফ নিয়ম",
      advancePlayoffs: "প্লে-অফে উন্নীত",
      qualified: "যোগ্যতা অর্জন",
      raceOpen: "লড়াই চলমান",
      latestResult: "সর্বশেষ ফলাফল",
      allMatches: "সব ম্যাচ",
      viewScorecard: "সম্পূর্ণ স্কোরকার্ড দেখুন",
      playerOfMatch: "ম্যান অব দ্য ম্যাচ",
      fullTable: "সম্পূর্ণ টেবিল",
      pointsTable: "পয়েন্ট টেবিল",
      liveScorer: "লাইভ স্কোরার খুলুন",
      shareStandings: "টেবিল শেয়ার",
      playoffRace: "প্লে-অফ সমীকরণ",
    },
    matches: {
      schedule: "সূচি",
      title: "ম্যাচ ও ফলাফল",
      subtitle: "স্কোরকার্ড দেখতে যেকোনো সম্পন্ন ম্যাচে ট্যাপ করুন",
      all: "সব",
      completed: "সম্পন্ন",
      upcoming: "আসন্ন",
      final: "সমাপ্ত",
      next: "পরবর্তী",
      playoff: "প্লে-অফ",
      grandFinal: "গ্র্যান্ড ফাইনাল",
      scorecard: "স্কোরকার্ড",
      share: "শেয়ার",
    },
    table: {
      eyebrow: "অটো-ক্যালকুলেটেড",
      title: "পয়েন্ট টেবিল ও NRR",
      subtitle: "লিগের ফলাফল থেকে স্বয়ংক্রিয়ভাবে হিসাবকৃত",
      officialStandings: "অফিসিয়াল পয়েন্ট টেবিল",
      playoffZone: "প্লে-অফ জোন",
      qualified: "উত্তীর্ণ",
      playoffCutoff: "প্লে-অফ কাটঅফ",
      nrrBreakdown: "নেট রান রেট বিশ্লেষণ",
      runsOversFor: "স্কোর (রান / ওভার)",
      runsOversAgst: "প্রতিপক্ষের রান / ওভার",
      ruleTitle: "অফিসিয়াল ক্রিকেট NRR নিয়ম",
      shareTable: "টেবিল শেয়ার",
      playoffBracket: "প্লে-অফ সমীকরণ",
    },
    stats: {
      eyebrow: "সিজন অ্যানালিটিক্স",
      title: "পরিসংখ্যান ও লিডারবোর্ড",
      subtitle: "রেকর্ডকৃত সব স্কোরকার্ড থেকে স্বয়ংক্রিয় হিসাব",
      orangeCap: "সর্বোচ্চ রান",
      purpleCap: "সর্বোচ্চ উইকেট",
      motm: "ম্যান অব দ্য ম্যাচ",
      records: "টুর্নামেন্ট রেকর্ড",
      runs: "রান",
      wickets: "উইকেট",
      awards: "অ্যাওয়ার্ড",
      allTeams: "সব দল",
      partialNote:
        "সম্পন্ন ম্যাচের স্কোরকার্ডে সংরক্ষিত ব্যক্তিগত পরিসংখ্যান (এবং আপনার লাইভ স্কোরার আপডেট) থেকে লিডারবোর্ড তৈরি হয়।",
    },
    teams: {
      eyebrow: "ফ্র্যাঞ্চাইজি",
      title: "দল ও স্কোয়াড",
      subtitle: "অফিসিয়াল খেলোয়াড় তালিকা",
      playersRegistered: "নিবন্ধিত খেলোয়াড়",
      officialSquad: "অফিসিয়াল স্কোয়াড তালিকা",
      captain: "অধিনায়ক",
      h2h: "মুখোমুখি",
    },
    admin: {
      eyebrow: "ম্যাচ সেন্টার",
      title: "লাইভ স্কোরার ও অ্যাডমিন",
      subtitle: "বল-বাই-বল স্কোরিং, ফলাফল এডিট ও JSON ব্যাকআপ",
      liveScorerTab: "লাইভ স্কোরার",
      editMatchTab: "ম্যাচ এডিট",
      dataToolsTab: "ডেটা ও ব্যাকআপ",
      saveResult: "টেবিলে ফলাফল সংরক্ষণ করুন",
      savedToast: "ম্যাচ সংরক্ষিত! পয়েন্ট টেবিল ও পরিসংখ্যান আপডেট হয়েছে।",
      exportJson: "JSON ডাউনলোড",
      importJson: "JSON ইমপোর্ট",
      resetData: "ডিফল্টে রিসেট",
    },
    common: {
      copied: "ক্লিপবোর্ডে কপি হয়েছে!",
      close: "বন্ধ করুন",
      winner: "বিজয়ী",
    },
  },
};

export function getTeamDisplayName(
  teamName: string,
  teamShort: string,
  lang: Lang
): string {
  if (lang === "en") return teamName;
  const bnMap: Record<string, string> = {
    NS: "নারিশ স্ট্রাইকার্স",
    NSK: "নারিশ সুপার কিংস",
    NTB: "নারিশ থান্ডারবোল্ট",
    NR: "নারিশ রয়্যালস",
  };
  return bnMap[teamShort] ?? teamName;
}
