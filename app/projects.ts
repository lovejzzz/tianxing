export type Project = {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  year: string;
  role: string;
  accent: string;
  /** Kept off the iPhone, the "Up next" chain and the sitemap; the page still renders. */
  hidden?: boolean;
  /** A notice on the app icon and on the page title: a release date, or a one-line "New Version!". */
  badge?: { label?: string; value: string };
  externalUrl: string;
  externalLabel: string;
  tagline: string;
  description: string;
  note: string;
  hero: {
    src: string;
    displaySrc?: string;
    alt: string;
    width: number;
    height: number;
    fit?: "cover" | "contain";
    position?: string;
    /** Crop into the most telling part of a full-page screenshot. */
    zoom?: number;
    /** Frame shape for stills that are not 16:10, e.g. "2.39 / 1" for scope film. */
    aspect?: string;
    repeatInGallery?: boolean;
    /** Where a click on the hero goes, e.g. the live product it shows. */
    href?: string;
  };
  leadMedia?: number[];
  featuredFilm?: {
    title: string;
    format: string;
    description: string;
    /** Either a YouTube film or a self-hosted file in /public. */
    youtubeId?: string;
    /** A vertical film, shown in a phone frame. */
    portrait?: boolean;
    /** Open the page with this film instead of the hero. */
    lead?: boolean;
    src?: string;
    url: string;
    linkLabel?: string;
    poster?: string;
  };
  livePreview?: { url: string; label: string; note: string };
  /** An earlier generation of the same product, shown as its own chapter. */
  predecessor?: {
    eyebrow: string;
    title: string;
    version: string;
    description: string;
    url: string;
    linkLabel: string;
    image: { src: string; displaySrc?: string; alt: string; width: number; height: number };
    lessons: { title: string; body: string }[];
  };
  /** The shipping version, shown as a chip in the hero that jumps to the timeline. */
  currentRelease?: { version: string; headline: string };
  /**
   * Releases told in full, newest first. The newest gets headline cards with
   * pictures, shelves of posters and the smaller changes; earlier ones are
   * shown compactly beneath it.
   */
  updates?: {
    version: string;
    date: string;
    title: string;
    description: string;
    headliners: { title: string; body: string; image: string; alt: string }[];
    shelves?: { title: string; description: string; items: { name: string; group: string; image: string; width?: number; height?: number }[] }[];
    more: string[];
  }[];
  /** Every shipped version, oldest first, rendered as a timeline. */
  versions?: {
    eyebrow: string;
    title: string;
    description: string;
    releases: { version: string; date: string; title: string; highlights: string[] }[];
  };
  /** The characters of a game, shown as a row of cards. */
  cast?: {
    eyebrow: string;
    title: string;
    description: string;
    members: { name: string; role: string; image: string; quote: string; facts: { label: string; value: string }[] }[];
  };
  caseStudy?: {
    summary: string;
    problem: string;
    exactRole: string;
    collaboration: string;
    decisions: string[];
    constraints: string[];
    results: string[];
    built: string[];
  };
  model?: {
    /** Oversized watermark word behind the section. */
    mark?: string;
    eyebrow: string;
    title: string;
    version: string;
    description: string;
    principles: { title: string; body: string }[];
  };
  features: { title: string; body: string }[];
  media: { type: "image" | "video" | "youtube"; src: string; displaySrc?: string; alt: string; caption?: string; portrait?: boolean; width?: number; height?: number; chrome?: boolean; poster?: string; gallery?: boolean; /** Where a click goes instead of the full-resolution file, e.g. the page the screenshot shows. */ href?: string; linkLabel?: string }[];
};

export const projects: Project[] = [
  {
    slug: "folio",
    title: "Folio",
    shortTitle: "Folio",
    category: "AI · Education",
    year: "2026",
    role: "Product, design & engineering",
    accent: "indigo",
    externalUrl: "https://folio.university",
    externalLabel: "Open Folio",
    tagline: "Describe a course. Folio writes all of it.",
    description: "Say what you teach, in a line. Folio asks only what the line left out, outlines the course for you to change, then writes every material for every lesson, checked before it reaches you.",
    note: "Your course, bound together. No sign-up needed to start.",
    hero: { src: "/media/projects/folio-home.png", displaySrc: "/media/optimized/folio-home.webp", alt: "Folio homepage asking “What do you want to teach?” with a four-lesson statistics brief typed in", width: 1440, height: 900, position: "50% 34%", zoom: 1.7, href: "https://folio.university" },
    featuredFilm: {
      title: "Folio",
      format: "Product film · 1:56 · 4K",
      description: "Sociology, calculus, and algorithms, each a real build on the live site, shown faster. One line in; every material out.",
      youtubeId: "nvdMP4tHG0I",
      url: "https://youtu.be/nvdMP4tHG0I",
      poster: "/media/optimized/folio-map.webp",
    },
    caseStudy: {
      summary: "Write the whole course. Show what was checked, and what is yours to check.",
      problem: "EduTool proved teachers want a whole course, not a wall of AI text. But its materials were written side by side, so one edit could leave the rest quietly out of date, and a single small model could only check so much.",
      exactRole: "Product strategy, UX, design system, architecture, AI pipeline, front-end, film, and release.",
      collaboration: "Independent. Designed, built, and shipped end to end.",
      decisions: [
        "Every material is built from one course document, so a change knows what it affects.",
        "Ask clarifying questions only when the brief is unclear. A clear brief gets none.",
        "Split the work between models: one writes, a second reviews every plan.",
        "Answers are computed by a program, and R and Python code is actually run.",
      ],
      constraints: [
        "Built for North American classrooms; courses are written in English.",
        "Software checks are not classroom readiness, so each lesson carries a “Yours to check” list.",
        "Real models cost money: Folio credits, your own key, or a local model.",
      ],
      results: [
        "Live at folio.university, at v0.0.43.",
        "A 15-lesson course builds in about four to seven minutes.",
        "Exports to Word, native PowerPoint, PDF, Google Docs, and QTI, with separate student and teacher copies.",
        "1,176 unit tests and 167 browser tests, under a 150 KB first-load budget.",
      ],
      built: [
        "Course schema, change tracking, history and undo, and cross-material checks.",
        "Multi-model pipeline, credits, sync, and the release pipeline.",
        "The “paper and ink” design system, every screen, the exporters, and the launch film.",
      ],
    },
    model: {
      mark: "Folio",
      eyebrow: "HOW IT HOLDS TOGETHER",
      title: "Checked, then yours",
      version: "V0.0.43",
      description: "Folio shows what a program worked out, and what is yours to check. Every word stays yours to change.",
      principles: [
        { title: "Asks first", body: "Clarifying questions only when the brief leaves something out. Then an outline you change before anything is written." },
        { title: "Two models", body: "One writes the course. A second reviews every lesson plan before you see it." },
        { title: "Worked, not guessed", body: "Numbers are computed by a program. Code on a slide is actually run." },
        { title: "Changes ripple", body: "Edit one thing and what depends on it is marked for updating. Your own edits are kept." },
      ],
    },
    features: [
      { title: "Every material, every lesson", body: "Syllabus, lesson plans with minutes and notes, slides, handouts, assignments and rubrics, quiz bank, discussions, study guides, and FAQ." },
      { title: "Slides that teach", body: "Tables, charts, step chains, side-by-side comparisons, and methods shown as they run." },
      { title: "Ask for a change in words", body: "⌘K edits the whole course and shows what it will write, and what that costs, first." },
    ],
    media: [
      { type: "image", src: "/media/projects/folio-map.png", displaySrc: "/media/optimized/folio-map.webp", alt: "Folio course map: four lessons as rows, materials as colour-tabbed columns", caption: "The map: every lesson against every material.", width: 1440, height: 900, href: "https://folio.university", linkLabel: "Open Folio" },
      { type: "image", src: "/media/projects/folio-lesson.png", displaySrc: "/media/optimized/folio-lesson.webp", alt: "A Folio lesson plan with key ideas and a timed warm-up, teach, and practice sequence with teacher notes", caption: "One lesson, in teaching order, planned to the minute.", width: 1440, height: 900, href: "https://folio.university", linkLabel: "Open Folio" },
      { type: "image", src: "/media/projects/folio-slides.png", displaySrc: "/media/optimized/folio-slides.webp", alt: "Folio slide deck with a filmstrip of slides, a title slide on stage, and speaker notes", caption: "Slides: filmstrip, stage, and speaker notes kept to the teacher copy.", width: 1440, height: 900, href: "https://folio.university", linkLabel: "Open Folio" },
      { type: "image", src: "/media/projects/folio-quiz-dark.png", displaySrc: "/media/optimized/folio-quiz-dark.webp", alt: "Folio quiz bank in dark mode with a multiple-choice question and its teacher-only explanation", caption: "The quiz bank, dark. Student copies never carry answers.", width: 1440, height: 900, href: "https://folio.university", linkLabel: "Open Folio" },
    ],
    predecessor: {
      eyebrow: "THE FIRST GENERATION",
      title: "EduTool.dev",
      version: "V0.20.08",
      description: "Folio began as EduTool: one description in, ten linked materials out, checked by Scion, a model that ran privately in the browser.",
      url: "https://edutool.dev",
      linkLabel: "Visit EduTool.dev",
      image: { src: "/media/projects/edutool-generation.png", displaySrc: "/media/optimized/edutool-generation.webp", alt: "EduTool workspace showing a lesson plan with objectives, source evidence, a timed warm-up, and the session outline", width: 1800, height: 1125 },
      lessons: [
        { title: "What it proved", body: "Teachers want a whole course, not a wall of AI text, and their own poems, dialogues, and data must stay verbatim." },
        { title: "What it taught", body: "Materials written side by side drift apart, and one small model can only check so much. Folio fixes both." },
        { title: "What carried over", body: "Ten materials, one brief, computed answers, and honesty about what still needs a teacher’s review." },
      ],
    },
  },
  {
    slug: "surge-method",
    title: "Surge Method",
    shortTitle: "Surge",
    category: "iOS · Health & Fitness",
    year: "2026",
    role: "Concept, product, design & iOS",
    accent: "blue",
    badge: { value: "New Version!" },
    externalUrl: "https://apps.apple.com/us/app/surge-method/id6758555101",
    externalLabel: "View on the App Store",
    tagline: "More reps. Less burnout.",
    description: "Three ways to train anything you can count or hold. SURGE is a wave that climbs to your peak. CLIMB starts with your biggest set, steps down, and grows session by session. GROOVE spreads small, easy sets across your day.",
    note: "No account. No internet. No data collection. History stays on-device.",
    currentRelease: { version: "1.5", headline: "GROOVE arrives" },
    hero: { src: "/media/surge/surge-groove-day.png", displaySrc: "/media/optimized/surge-groove-day.webp", alt: "Surge Method 1.5: a GROOVE day, push-ups at 50 of 100 with a set of 10 due now and pull-ups coming up", width: 1320, height: 2868, fit: "contain" },
    featuredFilm: {
      title: "The wave, in motion",
      format: "Introducing Surge Method · 0:33",
      description: "The method in thirty-three seconds: a warm-up, push sets that climb, recovery sets that drop, and one peak.",
      youtubeId: "5CNQjKtFJy0",
      url: "https://youtu.be/5CNQjKtFJy0",
      poster: "/media/optimized/surge-film-poster.webp",
    },
    model: {
      mark: "1.5",
      eyebrow: "THREE METHODS",
      title: "A wave, a climb, a groove",
      version: "V1.5",
      description: "Pick the method per activity, in REPS or TIME. Train hard in one session, or a little all day.",
      principles: [
        { title: "SURGE", body: "Warm up, then push sets climb while recovery sets drop, up to one peak set. More total work without burning out." },
        { title: "CLIMB", body: "Five descending sets with timed rest. Rate it Easy, Good, or Hard and the plan adapts. Each block ends in a test." },
        { title: "GROOVE", body: "Say how many and until when: 100 push-ups by 6 pm. Surge splits it into small sets and reminds you. Miss one and nothing piles up." },
        { title: "Reps or holds", body: "Push-ups and squats, or planks, hangs, and wall sits. All three methods work for both." },
      ],
    },
    versions: {
      eyebrow: "VERSION HISTORY",
      title: "From a wave to a whole day",
      description: "Six releases in 2026, each on the App Store. One wave grew into a plan that keeps climbing, then into sets that fill a day.",
      releases: [
        { version: "1.0", date: "Jan 2026", title: "The Surge wave", highlights: ["Push sets climb, recovery sets drop, up to your peak.", "Reps or time, from one target.", "A private log for every activity."] },
        { version: "1.1", date: "May 2026", title: "Juicier motion", highlights: ["Springy sets, wave bars, and transitions.", "A boss entrance for the peak set.", "A 3·2·1 count-in for timed sets."] },
        { version: "1.2", date: "Sep 2026", title: "CLIMB arrives", highlights: ["Descending sets that adapt to Easy, Good, or Hard.", "Find your max in one all-out set.", "Hands-free push-ups, counted by the front camera."] },
        { version: "1.3", date: "Oct 2026", title: "Beyond the app", highlights: ["Rest on the Lock Screen and in the Dynamic Island.", "A Home Screen widget for the next session.", "Share cards, a rest dial, and a spoken 3, 2, 1."] },
        { version: "1.4", date: "Oct 2026", title: "CLIMB for holds", highlights: ["TIME gets CLIMB: planks, hangs, wall sits.", "Past the goal, the ring catches fire.", "Push-ups count a little deeper."] },
        { version: "1.5", date: "Dec 2026", title: "GROOVE arrives", highlights: ["100 push-ups by 6 pm, in small, easy sets.", "Too easy or too hard? The rest of the day adapts.", "A calm recorded voice, and a new icon."] },
      ],
    },
    caseStudy: {
      summary: "Make progress obvious while you are moving, and keep it growing after day one.",
      problem: "Most workout apps either prescribe a flat plan or just count. Surge 1.0 turned one target into a wave anyone could follow mid-set, but a wave doesn’t tell you what to do next week. The app had to keep you climbing without ever needing an account.",
      exactRole: "Concept, training system, UX, visual design, sound, iOS engineering, testing, App Store assets, and release.",
      collaboration: "Independent. Designed, built, and shipped solo.",
      decisions: [
        "Three methods, one app: the SURGE wave for a single session, CLIMB for a plan that grows, GROOVE for a day at home.",
        "One deterministic engine for reps and holds, tested from a baseline of 3 to 150.",
        "Sound, haptics, and the press ball carry state, so you never read the screen mid-rep.",
        "Missing never punishes you: a skipped session holds the plan, a missed GROOVE set is just missed.",
      ],
      constraints: [
        "Camera counting needs TrueDepth hardware, so it is offered only for push-ups.",
        "The first sound of a session hissed on device; the audio graph was rebuilt twice.",
        "Offline privacy ruled out accounts, sync, and cloud planning.",
      ],
      results: [
        "On the App Store, at version 1.5.",
        "Six releases from January to December 2026.",
        "SURGE, CLIMB, and GROOVE in both REPS and TIME, with a widget, Live Activity, and share cards.",
        "347 automated tests; App Privacy stays “Data Not Collected”.",
      ],
      built: [
        "The wave planner, the CLIMB engine, the GROOVE day, and the rep, hold, tap, and camera counters.",
        "Every screen, the press ball and fire ring, and the synthesized sound.",
        "Widgets, Live Activities, store screenshots, privacy policy, and each release.",
      ],
    },
    features: [
      { title: "Hands-free push-ups", body: "Put the phone under your face. The front camera counts every rep. Nothing is recorded." },
      { title: "Rest you can see", body: "Turn the dial to change it. It counts down on the Lock Screen too." },
      { title: "Share your wins", body: "A card for every workout: each set, your total, and how far you’ve climbed." },
    ],
    media: [
      { type: "image", src: "/media/surge/surge-groove-setup.png", displaySrc: "/media/optimized/surge-groove-setup.webp", alt: "GROOVE setup: 100 push-ups until 3:30 PM, planned as 13 sets about 30 minutes apart", caption: "New in 1.5: say how many, and until when.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-wave-setup.png", displaySrc: "/media/optimized/surge-wave-setup.webp", alt: "Surge Method setup: SURGE in REPS, peak set 12, the wave of twelve sets previewed", caption: "SURGE: set a peak. See the wave.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-push-set.png", displaySrc: "/media/optimized/surge-push-set.webp", alt: "A Surge push set of 7 reps, set 2 of 12, with the wave below", caption: "Every set has a job.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-holds-setup.png", displaySrc: "/media/optimized/surge-holds-setup.webp", alt: "TIME · CLIMB setup for Plank: five descending holds, step 6 of 12", caption: "CLIMB for planks, hangs, and wall sits.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-hold.png", displaySrc: "/media/optimized/surge-hold.webp", alt: "A plank hold at 0:36, set 1 of 5", caption: "Holds close themselves.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-fire.png", displaySrc: "/media/optimized/surge-fire.webp", alt: "The last set of a push-up CLIMB, six reps past the goal, the ring on fire", caption: "Go past the goal. The ring catches fire.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-rest-dial.png", displaySrc: "/media/optimized/surge-rest-dial.webp", alt: "Rest dial counting down from 1:24 with set 2 coming up", caption: "Turn the ring to change your rest.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-holds-complete.png", displaySrc: "/media/optimized/surge-holds-complete.webp", alt: "Plank CLIMB complete, rated Good, with the next session previewed", caption: "Rate it. The plan adapts.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-stats.png", displaySrc: "/media/optimized/surge-stats.webp", alt: "Push-up activity stats: baseline 27, goal 41, a chart of tests and session volume", caption: "Watch your baseline climb.", portrait: true, width: 1320, height: 2868 },
      { type: "image", src: "/media/surge/surge-share-card.png", displaySrc: "/media/optimized/surge-share-card.webp", alt: "A share card: new best, 55 push-ups over five sets", caption: "A card for every win.", portrait: true, width: 1320, height: 2868 },
    ],
  },
  {
    slug: "here-we-go-film-studio",
    title: "Here We Go Film Studio",
    shortTitle: "Here We Go",
    category: "YouTube · Film Experiments",
    year: "Ongoing",
    role: "Direction, camera, edit & experiments",
    accent: "pink",
    badge: { value: "New Film!" },
    externalUrl: "https://www.youtube.com/@HereWeGoFilmStudio",
    externalLabel: "Visit the channel",
    tagline: "The lab notebook is a movie channel.",
    description: "A public lab for filmmaking experiments. Lenses, light, motion, texture, edits, and unfinished questions leave the hard drive and become studies.",
    note: "Every experiment should teach the next shot.",
    hero: {
      src: "/media/projects/here-we-go-sunset-hero.jpg",
      displaySrc: "/media/optimized/here-we-go-sunset-hero.webp",
      alt: "For Rest: Sunset by Here We Go Film Studio",
      width: 2560,
      height: 1440,
      position: "50% 50%",
    },
    featuredFilm: {
      title: "Sunset",
      format: "For Rest · Short film",
      description: "Fifty seconds at the edge of day.",
      youtubeId: "XMCr7upIROA",
      url: "https://www.youtube.com/watch?v=XMCr7upIROA",
      poster: "/media/optimized/here-we-go-sunset-hero.webp",
    },
    features: [
      { title: "Camera as research", body: "Test exposure, movement, texture, and material by shooting." },
      { title: "Keep the process visible", body: "Questions and imperfections stay in the work." },
      { title: "Practice in public", body: "Technical curiosity becomes finished images and films." },
    ],
    media: [{
      type: "image",
      src: "/media/projects/here-we-go-sunset-hero.jpg",
      displaySrc: "/media/optimized/here-we-go-sunset-hero.webp",
      alt: "For Rest: Sunset by Here We Go Film Studio",
      caption: "For Rest: Sunset.",
      width: 2560,
      height: 1440,
    }, {
      type: "image",
      src: "/media/projects/channel-live.png",
      displaySrc: "/media/optimized/channel-live.webp",
      alt: "Here We Go Film Studio YouTube channel showing the For Rest film series",
      caption: "The channel. A public film lab.",
      width: 1800,
      height: 1125,
      chrome: false,
      href: "https://www.youtube.com/@HereWeGoFilmStudio",
      linkLabel: "Open the channel",
    }],
  },
  {
    slug: "otto-was-right",
    title: "Otto Was Right",
    shortTitle: "Otto",
    category: "iOS · Puzzle Game",
    year: "2026",
    role: "Game design, story, art & engineering",
    accent: "aqua",
    badge: { value: "New Version!" },
    currentRelease: { version: "1.5", headline: "Loading Bay" },
    externalUrl: "https://apps.apple.com/us/app/otto-was-right/id6819539423",
    externalLabel: "View on the App Store",
    tagline: "He can’t turn left. Lay the road.",
    description: "Unit 0770 cannot turn left any more.",
    note: "Free. No ads. No purchases. No account. English and 简体中文.",
    hero: { src: "/media/otto/otto-fork.jpg", displaySrc: "/media/optimized/otto-fork.webp", alt: "A screenprint of Otto, a small round robot, at a fork: the left road orange and fading, the right road black, his shadow leaning right", width: 2560, height: 1440, position: "50% 30%" },
    updates: [
      {
        version: "1.5",
        date: "November 17, 2026",
        title: "Loading Bay",
        description: "A new game in Rush about loading a trailer, six new shells, seven new sets, and one shell given in February.",
        headliners: [
          { title: "Loading Bay", body: "A new game in Rush. Fill the trailer before he drives out. A parcel only turns clockwise, and the last one in is the first one out, so load for the order of his route: straight on when he can, right when he can’t. Every day there is more to carry, and now and then a house gives him a coin. Opens at 54 stars.", image: "/media/otto/v1.5/loadingbay.webp", alt: "A trailer seen from above, its floor laid with parcels, with more parcels marked with house signs waiting beside it" },
        ],
        shelves: [{
          title: "In the store",
          description: "Six new shells.",
          items: [
            { name: "On display", group: "Store", image: "/media/otto/v1.5/skin_memphis.webp" },
            { name: "The surfer", group: "Store", image: "/media/otto/v1.5/skin_surfer.webp" },
            { name: "The matador", group: "Store", image: "/media/otto/v1.5/skin_matador.webp" },
            { name: "Blocks", group: "Store", image: "/media/otto/v1.5/skin_bauhaus.webp" },
            { name: "The visitor", group: "Store", image: "/media/otto/v1.5/skin_visitor.webp" },
            { name: "The luchador", group: "Store", image: "/media/otto/v1.5/skin_luchador.webp" },
          ],
        }, {
          title: "Seven new sets",
          description: "Each set on its own poster; its shells follow below.",
          items: [
            { name: "The allotment", group: "Set of two", image: "/media/otto/v1.5/bundle_allotment.webp" },
            { name: "Garage", group: "Set of three", image: "/media/otto/v1.5/bundle_garage.webp" },
            { name: "Snowline", group: "Set of three", image: "/media/otto/v1.5/bundle_snowline.webp" },
            { name: "Agency", group: "Set of three", image: "/media/otto/v1.5/bundle_noir.webp" },
            { name: "Three Guns", group: "Set of three", image: "/media/otto/v1.5/bundle_western.webp" },
            { name: "After Hours", group: "Set of three", image: "/media/otto/v1.5/bundle_afterhours.webp" },
            { name: "Team Turbo Three", group: "Set of four", image: "/media/otto/v1.5/bundle_turbo.webp" },
          ],
        }, {
          title: "In the sets",
          description: "Twenty-one shells across the seven sets.",
          items: [
            { name: "Seed packet", group: "The allotment", image: "/media/otto/v1.5/skin_seedpacket.webp" },
            { name: "The beekeeper", group: "The allotment", image: "/media/otto/v1.5/skin_beekeeper.webp" },
            { name: "The vocalist", group: "Garage", image: "/media/otto/v1.5/skin_vocalist.webp" },
            { name: "The guitarist", group: "Garage", image: "/media/otto/v1.5/skin_guitarist.webp" },
            { name: "The keyboard player", group: "Garage", image: "/media/otto/v1.5/skin_keytar.webp" },
            { name: "The ski instructor", group: "Snowline", image: "/media/otto/v1.5/skin_skiteacher.webp" },
            { name: "The ski jumper", group: "Snowline", image: "/media/otto/v1.5/skin_skijumper.webp" },
            { name: "The curler", group: "Snowline", image: "/media/otto/v1.5/skin_curler.webp" },
            { name: "The detective", group: "Agency", image: "/media/otto/v1.5/skin_detective.webp" },
            { name: "The lounge singer", group: "Agency", image: "/media/otto/v1.5/skin_singer.webp" },
            { name: "The informant", group: "Agency", image: "/media/otto/v1.5/skin_informant.webp" },
            { name: "The sheriff", group: "Three Guns", image: "/media/otto/v1.5/skin_sheriff.webp" },
            { name: "The bounty hunter", group: "Three Guns", image: "/media/otto/v1.5/skin_bounty.webp" },
            { name: "The stagecoach driver", group: "Three Guns", image: "/media/otto/v1.5/skin_coachman.webp" },
            { name: "The mummy", group: "After Hours", image: "/media/otto/v1.5/skin_mummy.webp" },
            { name: "The pharaoh", group: "After Hours", image: "/media/otto/v1.5/skin_pharaoh.webp" },
            { name: "The night guard", group: "After Hours", image: "/media/otto/v1.5/skin_guard.webp" },
            { name: "Turbo Red", group: "Team Turbo Three", image: "/media/otto/v1.5/skin_turbo_red.webp" },
            { name: "Turbo Blue", group: "Team Turbo Three", image: "/media/otto/v1.5/skin_turbo_blue.webp" },
            { name: "Turbo Yellow", group: "Team Turbo Three", image: "/media/otto/v1.5/skin_turbo_yellow.webp" },
            { name: "The kaiju", group: "Team Turbo Three", image: "/media/otto/v1.5/skin_kaiju.webp" },
          ],
        }, {
          title: "Going home",
          description: "Not sold. Given once to everyone who opens the game on 4 February 2027 or later.",
          items: [
            { name: "Going home", group: "Given on 4 February", image: "/media/otto/v1.5/skin_papercut.webp" },
          ],
        }],
        more: [
          "The store: each week two single shells and two from sets are on sale, so two sets have an Extra Sale. Every shelf, My Ottos too, stands cheapest first.",
          "Rush: the games are listed in the order they open, and the list scrolls when they no longer fit.",
        ],
      },
      {
        version: "1.4",
        date: "November 10, 2026",
        title: "Glass Town",
        description: "A new game in Rush on a district of cracked glass, three new shells, and a set given on Christmas Eve.",
        headliners: [
          { title: "Glass Town", body: "A new game in Rush. A district of cracked glass, and three tries a board. Pick any tile on the edge and he sets off from it; the glass he drives off stays broken for the tries after, so a try that fails can break the glass the next one needs. Reach the flag and the next board comes. The newsroom behind the glass puts it on the air. Opens at 180 stars.", image: "/media/otto/v1.4/glasstown.webp", alt: "A board of glowing cracked-glass tiles in a dark district, with the newsroom lit behind it" },
        ],
        shelves: [{
          title: "New shells",
          description: "Three in the store. Christmas Gifts is not sold: it is given to everyone who opens the game on Christmas Eve.",
          items: [
            { name: "The Collector", group: "Store", image: "/media/otto/v1.4/skin_collector.webp" },
            { name: "Yesterday", group: "Store", image: "/media/otto/v1.4/skin_yesterday.webp" },
            { name: "Dream", group: "Store", image: "/media/otto/v1.4/skin_dream.webp" },
            { name: "Christmas Gifts", group: "Opens on Christmas Eve", image: "/media/otto/v1.4/bundle_christmas.webp" },
            { name: "Father Christmas", group: "In Christmas Gifts", image: "/media/otto/v1.4/skin_santa.webp" },
            { name: "Sleigh Bells", group: "In Christmas Gifts", image: "/media/otto/v1.4/skin_reindeer.webp" },
            { name: "Do Not Open", group: "In Christmas Gifts", image: "/media/otto/v1.4/skin_present.webp" },
          ],
        }],
        more: [
          "Undo brings him back to the start even when no tile has been laid.",
        ],
      },
      {
        version: "1.3",
        date: "November 4, 2026",
        title: "Rival",
        description: "A new game in Rush against 0771, two new shells and a Thanksgiving set, and a quieter game around them.",
        headliners: [
          { title: "Rival", body: "A new game in Rush, against 0771. One board, one bag of tiles, a turn each: lay road, glass and arrow stickers, send your robot, and take the parcel before it does. You can see where the next one will land, so plan for two at once, or wait on the spot and let it drop on you. In the last round every parcel is a present, worth two. 0771 thinks out loud while it plays. One coin to sit down; win, and you take two; draw, and you have yours back. Opens at 144 stars.", image: "/media/otto/v1.3/rival.webp", alt: "0771 in its high chair across the board, a row of tiles laid out in front of it" },
        ],
        shelves: [{
          title: "New shells",
          description: "Two in the store, and a Thanksgiving set of three.",
          items: [
            { name: "The Racer", group: "Store", image: "/media/otto/v1.3/skin_racer.webp" },
            { name: "The Physio", group: "Store", image: "/media/otto/v1.3/skin_physio.webp" },
            { name: "Thanksgiving", group: "A new set", image: "/media/otto/v1.3/bundle_thanksgiving.webp" },
            { name: "Pilgrims", group: "In the Thanksgiving set", image: "/media/otto/v1.3/skin_pilgrim.webp" },
            { name: "First Light", group: "In the Thanksgiving set", image: "/media/otto/v1.3/skin_wampanoag.webp" },
            { name: "Tom Turkey", group: "In the Thanksgiving set", image: "/media/otto/v1.3/skin_turkey.webp" },
          ],
        }, {
          title: "New poster",
          description: "Super Late, as two windows one over the other.",
          items: [
            { name: "Super Late", group: "New poster", image: "/media/otto/v1.3/bundle_superlate.webp" },
          ],
        }],
        more: [
          "New sounds all through the game, and through the first night’s story: the cuts between scenes, the claw that brings him back, the lights coming on across the map.",
          "Rampage: the arena is bigger, and your coins are at the top right; each one you win flies up into them.",
          "Rampage: when you ask to leave, the game stands still behind the question.",
          "Tin Pallet: the tilt sign on the panel is bigger, and easier to touch.",
          "How to play: SKIP comes up when you tap the screen three times quickly.",
          "Quieter where it should be: the headphones before the title come up in silence, a new road’s name no longer chimes, and the bells, the title cards’ tone, the rain on his shell and a few small whooshes are gone.",
          "The store: each week two single shells and one from a set are on sale, and the sets stand cheapest first.",
          "Super Late has a new poster, two windows one over the other. Night Mail and Night Cab are now 15 coins each, or 21 together.",
        ],
      },
      {
        version: "1.2",
        date: "November 2, 2026",
        title: "Tin Pallet",
        description: "A new way to play in Rush, a wilder Rampage, two small boards to learn on, and new headphones.",
        headliners: [
          { title: "Tin Pallet", body: "A new way to play in Rush. A steel board on a tray, held in two hands; the wooden tiles slide when you tip it, the steel and the glass stay put. Make him a road, press the green button, and he goes. Tilt the phone, or use the stick. Your best time is kept. Opens at 108 stars.", image: "/media/otto/v1.2/tinpallet.webp", alt: "Two hands holding a steel board of tiles, the wooden ones slid to one side" },
          { title: "Rampage, wilder", body: "A red portal and a blue one: in at one, out of the other, still going the same way. After forty seconds, a duck with a bomb on its back and ten seconds on the clock: push it into the water and the ground around it is patched, the crates there are yours; leave it, and it takes the floor with it. And you can ride any duck now, the mother too. It runs twice as fast, and goes red, and smokes.", image: "/media/otto/v1.2/rampage2.webp", alt: "A Rampage floor with a red portal, a blue portal and a duck carrying a bomb with nine seconds left" },
          { title: "How to play", body: "Now at the top of Options: two small boards to lay and send him down yourself, with a finger showing where. The boards also come back after every 8:00, and SKIP asks before it goes.", image: "/media/otto/v1.2/howto.webp", alt: "A small practice board with a finger pointing at the empty square to lay" },
          { title: "New headphones", body: "The headphones before the title are made again. The old pair (left) has made way for a 1970s hi-fi pair: stitched leather, brushed aluminium, a coiled cord, an amber lamp that breathes. Finish the first night, and the next time you open the game Otto’s own pair is waiting (right).", image: "/media/otto/v1.2/headphones.webp", alt: "Three pairs of headphones on black: the old pair, a 1970s hi-fi pair with a coiled cord, and Otto’s own" },
        ],
        shelves: [{
          title: "Eight new shells",
          description: "Five in the store, two new sets, and one for the 21st floor.",
          items: [
              { name: "The Street Performer", group: "Store", image: "/media/otto/v1.2/skin_busker.webp" },
              { name: "VHS", group: "Store", image: "/media/otto/v1.2/skin_vhs.webp" },
              { name: "Best Dad", group: "Store", image: "/media/otto/v1.2/skin_dad.webp" },
              { name: "Best Mom", group: "Store", image: "/media/otto/v1.2/skin_mom.webp" },
              { name: "Best Daughter", group: "Store", image: "/media/otto/v1.2/skin_daughter.webp" },
              { name: "Family", group: "A family on a sitcom set", image: "/media/otto/v1.2/bundle_family.webp" },
              { name: "Super Late", group: "The late shift", image: "/media/otto/v1.2/bundle_superlate.webp", width: 360, height: 367 },
              { name: "Calisthenics", group: "21st floor of Burn Out", image: "/media/otto/v1.2/skin_calisthenics.webp" },
          ],
        }, {
          title: "New posters",
          description: "Five shells from before, in new posters.",
          items: [
              { name: "Clockwork", group: "New poster", image: "/media/otto/v1.2/skin_clockwork.webp" },
              { name: "Night Mail", group: "New poster", image: "/media/otto/v1.2/skin_post.webp", width: 360, height: 329 },
              { name: "Night Cab", group: "New poster", image: "/media/otto/v1.2/skin_taxi.webp", width: 360, height: 356 },
              { name: "Last Tram", group: "New poster", image: "/media/otto/v1.2/skin_tram.webp" },
              { name: "Bomberman", group: "New poster", image: "/media/otto/v1.2/skin_bomber.webp" },
          ],
        }],
        more: [
          "A shell you earn now shows itself: its poster comes up and catches the light. Touch it to see its page; go back, and you play on where you were.",
          "Night Mail and Night Cab are now 5 coins each, or both together as Super Late.",
          "SEND HIM goes grey when the road is laid the same way it already failed. You can still press it.",
          "A plank you knock out breaks and sinks. Put it back, and the same pieces come up out of the water.",
          "On every road of the first district, the line showing where he will go turns green once it gets him home. The district’s last road is new, and harder.",
          "At 8:00 the finger is always there, and draws back slowly when you send him.",
          "Tap your coins in the store to see where coins come from; your coins and what they went on are now shown as pictures, with how each shell was earned.",
          "Every question now dims the screen, softens it, and puts the sound under water.",
          "Open a shell from this page and go back: you land here again, where you were.",
          "And one shell that only comes to those who keep trying.",
          "A new icon, printed in four inks.",
        ],
      },
      {
        version: "1.1",
        date: "November 2026",
        title: "Night Two",
        description: "A second night in the rain, a cheetah loose on the roads, and a new way to play Rush.",
        headliners: [
          { title: "Night Two", body: "A second night in the rain: twelve new districts under neon, its own story, its own fork and two new endings.", image: "/media/otto/v1.1/night2.webp", alt: "A street of Bo City at night under neon signs and paper lanterns" },
          { title: "The cheetah", body: "A security unit on four fast legs, let out of its cage to bring him in. It hunts the roads of the sixth district: keep out of its way. Where it goes after that is in the story.", image: "/media/otto/v1.1/hound.webp", alt: "A glowing spotted security cheetah standing on a lit road at night" },
          { title: "Rampage", body: "A new way in Rush. He walks until he hits a wall; you have one red button. Opens at 72 stars.", image: "/media/otto/v1.1/rampage.webp", alt: "A control panel with a big red right-turn button, a green button and a gauge" },
          { title: "Choose again", body: "Once a night has had its ending, go back into its twelfth district and send him the other way. No need to play the night again.", image: "/media/otto/v1.1/fork.webp", alt: "A snapshot of the city skyline at dusk in a yellow frame" },
        ],
        shelves: [{
          title: "Nine new shells",
          description: "Each with the poster of a film he never made.",
          items: [
            { name: "Foody", group: "Store", image: "/media/otto/v1.1/skin_foody.webp" },
            { name: "The noodle stand", group: "Store", image: "/media/otto/v1.1/skin_noodle.webp" },
            { name: "The photographer", group: "Store", image: "/media/otto/v1.1/skin_photographer.webp" },
            { name: "The stunt double", group: "Store", image: "/media/otto/v1.1/skin_stunt.webp" },
            { name: "Keep Rolling", group: "The star and his double", image: "/media/otto/v1.1/bundle_rolling.webp" },
            { name: "Spotted collar", group: "A Night Two ending", image: "/media/otto/v1.1/skin_dogtag.webp" },
            { name: "Unboxed", group: "A Night Two ending", image: "/media/otto/v1.1/skin_unboxed.webp" },
            { name: "The Survivalist", group: "Earned with stars", image: "/media/otto/v1.1/skin_survivalist.webp" },
            { name: "The Perfectionist", group: "Earned with stars", image: "/media/otto/v1.1/skin_perfectionist.webp" },
          ],
        }],
        more: [
          "One Shot now opens at 36 stars.",
          "A banner tells you whenever something opens, wherever you are.",
          "At 8:10 you see the way he will go before he sets off.",
          "The last road of every district made again, with its coin back at the end.",
          "Fireworks over the city once the first night is done, and a bigger flag on the goal.",
          "New posters for Foody, Action Star and The Stunt Double, and a new icon.",
        ],
      },
    ],
    featuredFilm: {
      title: "Otto Was Right",
      format: "App preview · 0:28 · Vertical",
      description: "A terminal line from dispatch, seventy-two orders, and a robot who only goes straight or right. Straight from the game, with no captions added.",
      src: "/media/otto/otto-preview.mp4",
      portrait: true,
      lead: true,
      url: "https://apps.apple.com/us/app/otto-was-right/id6819539423",
      linkLabel: "App Store page",
      poster: "/media/optimized/otto-preview-poster.webp",
    },
    model: {
      mark: "0770",
      eyebrow: "THE ONE RULE",
      title: "Straight, right, never left",
      version: "UNIT 0770",
      description: "That is all Otto knows. It is also all you need to send him anywhere in the city.",
      principles: [
        { title: "Straight if he can", body: "Where there is road ahead, he takes it. He never stops to think about it." },
        { title: "Right if he cannot", body: "No road ahead, he turns right. He will circle a block to get where he is going." },
        { title: "Never left", body: "His left steering failed. A road that asks him to turn left is a road he cannot take." },
        { title: "You lay the road", body: "Tap to lay a tile or knock out a loose plank, then send him. Fewest tiles and fewest steps are not always the same plan." },
      ],
    },
    caseStudy: {
      summary: "A puzzle with one rule, and a story that hides inside it.",
      problem: "Most path puzzles let you steer. Otto Was Right takes the steering away: the only thing you control is the road, and the robot obeys one rule you can read in a second. Seventy-two roads had to stay surprising under that rule without ever becoming a maze of guesswork.",
      exactRole: "Game rules, level search, story and script, art direction, Unity engineering, Blender asset pipeline, sound, store materials, and release.",
      collaboration: "Independent. Designed, built, and shipped solo.",
      decisions: [
        "One rule for the robot, so every puzzle is about the road, not the controls.",
        "Every road was found by an offline search and proven by an exhaustive solver.",
        "Three ticks per delivery: delivered, fewest tiles, fewest steps. The last two pull apart.",
        "The story is told in the margins: order notes, a dispatcher’s lines, and a fork at the end.",
      ],
      constraints: [
        "Roads a player could read at a glance were remade: 25 of them in one late pass.",
        "The story stills, shell posters and music were made with AI tools from my prompts and direction.",
        "Offline by design: no account, no ads, no data collected.",
      ],
      results: [
        "Released on the App Store on October 29, 2026. Version 1.1 followed in November, 1.2 on November 2, 1.3 on November 4, 1.4 on November 10, and 1.5 on November 17.",
        "Two nights: seventy-two roads in the first, twelve more districts in the second, four endings, and a weekly map on Game Center.",
        "Forty-odd shells to earn by playing. Nothing to buy.",
      ],
      built: [
        "The road rules, autopilot, level search and solver in pure C#.",
        "Bo City in Unity 6: twelve districts built through a Blender pipeline, in the rain.",
        "The film-titles interface, the sound set, the trailer, and every store asset.",
      ],
    },
    features: [
      { title: "Things that change", body: "Glass that breaks behind him. Belts that carry him, and buttons that turn them. Streets with no lamps, where you see only what his light has touched." },
      { title: "A night in Bo City", body: "Twelve districts from eight in the evening to eight in the morning, in the rain. After the eleventh, the road forks. Since 1.1, a second night under neon." },
      { title: "After the night", body: "A new map for everyone every Monday, a tower of roads against the clock, and shells for Otto, each with the poster of a film he never made." },
    ],
    media: [
      { type: "image", src: "/media/otto/otto-title.png", displaySrc: "/media/optimized/otto-title.webp", alt: "Otto Was Right title screen: Otto on a small cross of tiles above the words OTTO was right and BEGIN THE NIGHT", caption: "Begin the night.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-rooftops.png", displaySrc: "/media/optimized/otto-rooftops.webp", alt: "A road on the rooftops at 5:30 AM, with a coin beside Otto and tiles still to lay", caption: "Rooftops, 5:30 AM. A coin, a few steps out of the way.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-delivery-note.png", displaySrc: "/media/optimized/otto-delivery-note.webp", alt: "A delivery note for order 0051, a knife, with three ticks: delivered, fewest tiles, fewest steps", caption: "Three ticks on every note.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-dark-district.png", displaySrc: "/media/optimized/otto-dark-district.webp", alt: "A dark district where only the tiles Otto’s light has touched are visible", caption: "No lamps. Only what his light has touched.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-shrine-hill.png", displaySrc: "/media/optimized/otto-shrine-hill.webp", alt: "Shrine Hill at 3:10 AM, with belts, buttons and glass on the road", caption: "Shrine Hill. Belts, and the buttons that turn them.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-storm.png", displaySrc: "/media/optimized/otto-storm.webp", alt: "A road over the river at 6:50 AM in a storm", caption: "A storm on the river, near morning.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-this-week.png", displaySrc: "/media/optimized/otto-this-week.webp", alt: "This Week: a large blueprint map with ways found and coins brought home", caption: "This week: one map for everyone.", portrait: true, width: 1290, height: 2796 },
      { type: "image", src: "/media/otto/otto-shells.png", displaySrc: "/media/optimized/otto-shells.webp", alt: "The Tea House shell: a woodblock-style poster above Otto in a new livery", caption: "Shells, each with a film poster.", portrait: true, width: 1290, height: 2796 },
    ],
  },
  {
    slug: "bebop-puzzle",
    title: "Bebop Puzzle",
    shortTitle: "Bebop",
    category: "Game · Music Theory",
    year: "2025—2026",
    role: "Game design, sound & engineering",
    accent: "violet",
    externalUrl: "https://beboppuzzle.com",
    externalLabel: "Play Bebop Puzzle",
    tagline: "Learn the language of jazz with your hands.",
    description: "Build bebop lines by touch. Connect four-note pieces across a chord grid and hear every decision through a Rhodes-inspired instrument.",
    note: "6 chapters. 80 levels. Daily missions. Composer Mode. Printable board game.",
    hero: { src: "/media/projects/bebop-live.png", displaySrc: "/media/optimized/bebop-live.webp", alt: "Bebop Puzzle chord grid with melodic pieces ready to connect", width: 1800, height: 1125, position: "50% 40%", zoom: 1.5 },
    leadMedia: [0],
    livePreview: { url: "https://beboppuzzle.com", label: "Play Bebop Puzzle here", note: "Drag the pieces. Hear the line. Play the full campaign." },
    caseStudy: {
      summary: "Turn theory into play without flattening the music.",
      problem: "Jazz theory often starts with notation and jargon. Bebop Puzzle had to make voice leading, approaches, and enclosures tangible—without becoming a worksheet.",
      exactRole: "Game rules, learning design, UX, sound, web engineering, levels, and release.",
      collaboration: "Independent. Built the game, audio, content, and release.",
      decisions: [
        "Turn jazz vocabulary into four-note pieces with clear connection rules.",
        "Play every move instantly through a Rhodes-inspired instrument.",
        "Stretch one mechanic from lessons to composing, missions, and print.",
      ],
      constraints: [
        "Early concepts felt like worksheets with decorative sound.",
        "A valid connection could still sound weak.",
        "Drag and audio had to survive desktop, touch, and browser policies.",
      ],
      results: [
        "Live at beboppuzzle.com.",
        "Ships 6 chapters, 80 levels, daily missions, and Composer Mode.",
        "The same system works as a printable board game.",
      ],
      built: [
        "Puzzle grammar, melodic pieces, validation, progression, and 80 levels.",
        "Browser game, drag interaction, synth, playback, and audio feedback.",
        "Composer Mode, missions, lessons, print kit, identity, and release.",
      ],
    },
    features: [
      { title: "Theory becomes touch", body: "Arpeggios, neighbors, approaches, and enclosures become pieces." },
      { title: "Hear every decision", body: "Tempo, swing, tone, drive, reverb, and tremolo make the grid sing." },
      { title: "From lessons to play", body: "The campaign opens into composing, missions, and print-at-home play." },
    ],
    media: [
      { type: "youtube", src: "uRz4HQILA_c", alt: "Bebop Puzzle project video", caption: "How Bebop Puzzle turns jazz into play." },
      { type: "image", src: "/media/projects/bebop-live.png", displaySrc: "/media/optimized/bebop-live.webp", alt: "Bebop Puzzle first level in play", caption: "Hear the line. Place the pieces. Make the changes connect.", width: 1800, height: 1125 },
    ],
  },
  {
    slug: "quicky-resume",
    title: "Quicky Resume",
    shortTitle: "Quicky",
    category: "Web App · Productivity",
    year: "2026",
    role: "Product, design & engineering",
    accent: "mint",
    hidden: true,
    externalUrl: "https://quickyresume.com",
    externalLabel: "Make a resume",
    tagline: "A good resume should not fight you.",
    description: "Edit the resume—not a form. Write on the page, move the photo, tune the layout, check the fit, and export privately in your browser.",
    note: "Multiple resumes. Autosave. Offline. Letter or A4. PDF, PNG, or JPG.",
    hero: { src: "/media/projects/quicky-live.png", displaySrc: "/media/optimized/quicky-live.webp", alt: "Quicky Resume direct editing canvas and style controls", width: 1800, height: 1125, position: "30% 22%", zoom: 1.3 },
    livePreview: { url: "https://quickyresume.com", label: "Edit a resume here", note: "Write, style, review, and export on the page itself." },
    features: [
      { title: "Edit the page itself", body: "Words, sections, photos, type, and spacing—all in one canvas." },
      { title: "Private by default", body: "Resume data and job comparisons never leave the browser." },
      { title: "Ready for the final mile", body: "One-page checks, ATS preview, backups, and clean exports." },
    ],
    media: [{ type: "image", src: "/media/projects/quicky-live.png", displaySrc: "/media/optimized/quicky-live.webp", alt: "Quicky Resume style editor and resume preview", caption: "A real resume. Five layouts. Direct editing.", width: 1800, height: 1125 }],
  },
  {
    slug: "5279-emulsion",
    title: "5279 Emulsion Project",
    shortTitle: "5279",
    category: "Research · Film Imaging",
    year: "2025—2026",
    role: "Research, imaging & software",
    accent: "amber",
    externalUrl: "https://lovejzzz.github.io/90sKid/",
    externalLabel: "Read the research",
    tagline: "Rebuilding a film stock from the silver up.",
    description: "Rebuild Kodak VISION 500T 5279 from Panasonic GH7 ProRes RAW through physical events—not a color preset. The pipeline models silver halide, dye clouds, the negative mask, 2383 print, and a period 2K scan.",
    note: "V29: 165 full frames at 5760×4320. 12-bit projection and scan masters. No creative grade in the baseline.",
    hero: { src: "/media/film/5279-projection-hi.jpg", displaySrc: "/media/optimized/5279-projection-hi.webp", alt: "A projected reference frame from the 5279 emulsion reconstruction", width: 2560, height: 1920, position: "50% 44%" },
    livePreview: { url: "https://lovejzzz.github.io/90sKid/", label: "Explore the research here", note: "Versions, evidence, methods, and full-size frame comparisons." },
    features: [
      { title: "Physical image model", body: "Emulsion, dye, grain, print, and scan are explicit stages." },
      { title: "Versioned evidence", body: "Every iteration preserves the proof, errors, and technical record." },
      { title: "Motion, not a hero frame", body: "The baseline holds across a complete shot—not one lucky still." },
    ],
    media: [
      { type: "image", src: "/media/projects/5279-live.png", displaySrc: "/media/optimized/5279-live.webp", alt: "5279 Emulsion Project live research site", caption: "V29 research and motion-validation baseline.", width: 1800, height: 1125, gallery: false },
      { type: "image", src: "/media/film/5279-projection-hi.jpg", displaySrc: "/media/optimized/5279-projection-hi.webp", alt: "5279 2383 projection result", caption: "2383 projection. 2560×1920 reference frame.", width: 2560, height: 1920, chrome: false },
      { type: "image", src: "/media/film/5279-scan-hi.jpg", displaySrc: "/media/optimized/5279-scan-hi.webp", alt: "5279 period scan result", caption: "Period 2K scan. 2560×1920 reference frame.", width: 2560, height: 1920, chrome: false },
    ],
  },
  {
    slug: "start-where-you-are",
    title: "Start Where You Are",
    shortTitle: "Start Here",
    category: "Short Film · NYU",
    year: "2025",
    role: "Filmmaking",
    accent: "red",
    externalUrl: "https://www.youtube.com/watch?v=i0xL_qslx8A",
    externalLabel: "Watch on YouTube",
    tagline: "Begin with what is already here.",
    description: "A short film about starting with what is already here: the place, the people, the feeling. Made at NYU through performance, rhythm, and practical production.",
    note: "Start before conditions are perfect.",
    hero: { src: "/media/projects/start-where-you-are-scope.jpg", displaySrc: "/media/optimized/start-where-you-are-scope.webp", alt: "Black-and-white still from Start Where You Are", width: 1280, height: 536, aspect: "2.39 / 1" },
    features: [
      { title: "Performance first", body: "Camera and edit serve presence—not spectacle." },
      { title: "Limits become language", body: "A small production turned constraint into style." },
      { title: "Finish the film", body: "Made, completed, released. The work starts there." },
    ],
    media: [{ type: "youtube", src: "i0xL_qslx8A", alt: "Start Where You Are short film", caption: "Watch the complete film.", chrome: false, poster: "/media/optimized/start-where-you-are-scope.webp" }],
  },
  {
    slug: "texas-jack",
    title: "Texas Jack",
    shortTitle: "Texas Jack",
    category: "Game · Cards",
    year: "2024—2026",
    role: "Game design, AI & engineering",
    accent: "amber",
    badge: { value: "New Version!" },
    externalUrl: "https://lovejzzz.github.io/TexasJack/",
    externalLabel: "Play Texas Jack",
    tagline: "Blackjack’s race to 21, on a Hold’em board.",
    description: "You and the dealer each hold a private hand, but the cards in the middle count for both. The card you ask for might be the one that saves the dealer. Bet on what you can read, climb past three house dealers, or take a seat at a four-handed table.",
    note: "Rebuilt in October 2026: Western Noir, real betting, the Saloon Ladder.",
    hero: { src: "/media/texas-jack/tj-verdict.png", displaySrc: "/media/optimized/tj-verdict.webp", alt: "Texas Jack Quick Duel against Mara: a shared five and king break her at 24 while your 19 stands", width: 1800, height: 1125, position: "50% 48%", zoom: 1.24 },
    livePreview: { url: "https://lovejzzz.github.io/TexasJack/", label: "Take a seat here", note: "Mara’s wanted poster, then two guided hands. No sign-up, nothing to install." },
    model: {
      mark: "21",
      eyebrow: "THE SHARED BOARD",
      title: "Every card counts twice",
      version: "BOARD OR HAND",
      description: "The community row counts toward both totals. Where each card lands is the whole game.",
      principles: [
        { title: "Board", body: "Send the card to the middle. It counts for you and for the dealer. Free, as often as you like." },
        { title: "Hand", body: "Keep the card for yourself. Two per hand, so spend them when the board would help the dealer." },
        { title: "Read the range", body: "The dealer’s hole card is hidden, the board is not. The game shows what the dealer could hold: “Dealer 10–19”." },
        { title: "A pat dealer stands aside", body: "Once the dealer is on 17 or more, board cards count for you alone. You can break a drawing dealer, never a standing one." },
      ],
    },
    cast: {
      eyebrow: "THE SALOON LADDER",
      title: "Three dealers, three lessons",
      description: "Quick Duel is a climb. Each rival is a short match of your stake against their purse; break it, collect the bounty, and move up.",
      members: [
        { name: "Mara", role: "The Rock", image: "/media/optimized/tj-rival-mara.webp", quote: "Folds what can’t win and never bluffs. A raise means a real hand.", facts: [{ label: "House rule", value: "Never bluffs" }, { label: "Purse", value: "$250" }, { label: "Bounty", value: "$100" }, { label: "Teaches", value: "Bluff Mara" }] },
        { name: "Vex", role: "The Shark", image: "/media/optimized/tj-rival-vex.webp", quote: "Bluffs about one bet in five. Watch the bet, not the smile.", facts: [{ label: "House rule", value: "Two raises a round" }, { label: "Purse", value: "$500" }, { label: "Bounty", value: "$200" }, { label: "Teaches", value: "Catch Vex" }] },
        { name: "Sol", role: "The Spark", image: "/media/optimized/tj-rival-sol.webp", quote: "Calls almost anything, and draws to 18.", facts: [{ label: "House rule", value: "Draws to 18" }, { label: "Purse", value: "$800" }, { label: "Bounty", value: "$400" }, { label: "Teaches", value: "Value-bet Sol" }] },
      ],
    },
    caseStudy: {
      summary: "A rules mashup became a card game with real reads.",
      problem: "Texas Jack started as a rule: blackjack on a shared board. The remake had to turn that rule into decisions about reading another player, with a dealer that bets like a person but never cheats.",
      exactRole: "Game rules, economy and balance, dealer AI, art direction, interface, sound, testing, and release.",
      collaboration: "Independent. Designed, built, and shipped solo.",
      decisions: [
        "One choice per card, Board or Hand, instead of a menu of special moves.",
        "Fixed-limit betting, so no single hand can shove a whole purse.",
        "The dealer estimates its odds by sampling only the cards it cannot see. It never peeks at yours, or at the shoe.",
        "Three rivals with one house rule each, so every rung teaches one skill.",
      ],
      constraints: [
        "Press, Scout, Counter and table goals were cut: one clear choice beat five clever ones.",
        "Balance is tuned by simulating the real dealer AI against fixed player policies.",
        "Tested in Chromium only; Safari and iOS are not yet checked.",
      ],
      results: [
        "Live at lovejzzz.github.io/TexasJack, rebuilt in October 2026.",
        "A thinking player wins about 69% / 60% / 60% of matches against Mara, Vex and Sol. Betting every hand loses to all three.",
        "Hundreds of simulated hands per change: chips conserved, no stuck states, no errors.",
      ],
      built: [
        "Quick Duel, the Saloon Ladder, and the Four-Seat table, with a hand log and rival memory.",
        "The Western Noir look: walnut rail, lamplit baize, brass, wanted posters, a sheriff-star deck.",
        "Synthesised table sounds, self-hosted type, and a duel simulator for tuning.",
      ],
    },
    features: [
      { title: "A real betting duel", body: "Check or bet; facing a bet, call, raise or fold. A fold ends the hand unseen, so a bluff stays a mystery." },
      { title: "Rivals who remember", body: "Fold to them too often and they call lighter. Get caught bluffing and they stop believing your bets." },
      { title: "Four seats, one pot", body: "Call the board, draw a private card, or lock your total. Everyone else decides blind: ride the card, or lock before it lands." },
    ],
    media: [
      { type: "image", src: "/media/texas-jack/tj-first-hand.png", displaySrc: "/media/optimized/tj-first-hand.webp", alt: "The guided first hand: you on 9 against Mara’s 7–16 range, with a coach note to check", caption: "Two guided hands teach the shared board, then the bet.", width: 1800, height: 1125 },
      { type: "image", src: "/media/texas-jack/tj-winner.png", displaySrc: "/media/optimized/tj-winner.webp", alt: "A rubber-stamp WINNER splash: the board read paid off and your shared card broke the dealer", caption: "The board read paid off: your shared card broke the dealer.", width: 1800, height: 1125 },
      { type: "image", src: "/media/texas-jack/tj-four-seat.png", displaySrc: "/media/optimized/tj-four-seat.webp", alt: "The four-seat table at the Turn: Mara, Vex and Sol across the baize, a $200 pot, and Bet, Call the Final Board, Hand and Lock", caption: "Four-Seat: one pot, three rivals, and the same betting words.", width: 1800, height: 1125 },
    ],
  },
  {
    slug: "slotronome",
    title: "Slotronome",
    shortTitle: "Slotronome",
    category: "Music Tool · Web Audio",
    year: "2025",
    role: "Product, interaction, sound & code",
    accent: "orange",
    externalUrl: "https://lovejzzz.github.io/Slotronome/",
    externalLabel: "Pull the lever",
    tagline: "A slot machine that deals you a tempo.",
    description: "Stop practicing at the same comfortable speed. Set a range, pull the lever, and Slotronome deals the tempo—then keeps time.",
    note: "Pixel cabinet. Brass trim. Reels. Motion. Machine sound. All HTML, CSS, and Web Audio.",
    hero: { src: "/media/projects/slotronome-live.png", displaySrc: "/media/optimized/slotronome-live.webp", alt: "Slotronome pixel cabinet running at 86 BPM", width: 1800, height: 1125, position: "50% 22%", zoom: 1.22 },
    livePreview: { url: "https://lovejzzz.github.io/Slotronome/", label: "Pull the lever here", note: "Deal a tempo. Press start. Change the accents." },
    features: [
      { title: "Practice by chance", body: "Random or stepped tempos break the comfort-speed habit." },
      { title: "A real metronome", body: "Meters, accents, precise adjustment, bar counts, and keyboard control." },
      { title: "Tactile without images", body: "The cabinet is gradients, shadows, type, motion, and synthesized sound." },
    ],
    media: [{ type: "image", src: "/media/projects/slotronome-live.png", displaySrc: "/media/optimized/slotronome-live.webp", alt: "Slotronome running at 86 BPM", caption: "86 BPM. First beat glowing.", width: 1800, height: 1125 }],
  },
];

/** What the iPhone, "Up next" and the sitemap show. */
export const shownProjects = projects.filter((project) => !project.hidden);

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}
