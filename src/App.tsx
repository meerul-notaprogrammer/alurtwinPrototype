import {
  Fragment,
  useEffect,
  useReducer,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ReactNode,
} from "react";
import Icon from "./Icon";
import MapArt, {
  allLayers,
  noLayers,
  type Incident,
  type MapFeature,
  type MapLayers,
} from "./MapArt";

type ScreenId =
  | "welcome"
  | "demo-sign-in"
  | "set-area"
  | "home"
  | "alerts"
  | "alert-detail"
  | "map"
  | "map-feature"
  | "journey-review"
  | "circle"
  | "update-status"
  | "manage-circle"
  | "help"
  | "new-request"
  | "request-tracker"
  | "more"
  | "community-pulse"
  | "new-report"
  | "report-detail"
  | "emergency"
  | "shelter-detail"
  | "flood-ready"
  | "guide"
  | "quiz"
  | "flood-memory"
  | "past-incident"
  | "community-action"
  | "activity-detail"
  | "organise-activity"
  | "offline"
  | "settings";

type CircleStatus = "okay" | "evacuating" | "help" | null;
type QueueStatus = "pending" | "sending" | "sent";
type Stage = "before" | "during" | "after";
type Tone = "advisory" | "urgent" | "resolved" | "neutral";

type DemoState = {
  area: string;
  signedIn: boolean;
  incident: Incident;
  offline: boolean;
  notifications: boolean;
  circleStatus: CircleStatus;
  circleNote: string;
  reportSubmitted: boolean;
  queueStatus: QueueStatus;
  requestSent: boolean;
  requestType: string;
  shelterSaved: boolean;
  checks: Record<Stage, boolean[]>;
  quizComplete: boolean;
  joined: boolean;
  largeText: boolean;
  reminded: string[];
  invited: boolean;
  removed: boolean;
};

type Action =
  | { type: "patch"; value: Partial<DemoState> }
  | { type: "toggle-check"; stage: Stage; index: number }
  | { type: "reset" };

const STORAGE_KEY = "alurtwin-demo-v2";

const initialState: DemoState = {
  area: "Batu Belah, Klang",
  signedIn: false,
  incident: "closed",
  offline: false,
  notifications: true,
  circleStatus: null,
  circleNote: "",
  reportSubmitted: false,
  queueStatus: "pending",
  requestSent: false,
  requestType: "Evacuation support",
  shelterSaved: false,
  checks: {
    before: [true, false, false, false],
    during: [false, false, false, false],
    after: [false, false, false, false],
  },
  quizComplete: false,
  joined: false,
  largeText: false,
  reminded: [],
  invited: false,
  removed: false,
};

const screens: { id: ScreenId; name: string }[] = [
  { id: "welcome", name: "Welcome" },
  { id: "demo-sign-in", name: "Demo Sign-In" },
  { id: "set-area", name: "Set Your Area" },
  { id: "home", name: "Home" },
  { id: "alerts", name: "Alerts & Reminders" },
  { id: "alert-detail", name: "Alert Detail" },
  { id: "map", name: "Flood & Road Map / TwinView" },
  { id: "map-feature", name: "Map Feature Detail" },
  { id: "journey-review", name: "Journey Review" },
  { id: "circle", name: "Family Circle" },
  { id: "update-status", name: "Update My Status" },
  { id: "manage-circle", name: "Manage Circle" },
  { id: "help", name: "HelpLink" },
  { id: "new-request", name: "New Private Request" },
  { id: "request-tracker", name: "Request Tracker" },
  { id: "more", name: "More" },
  { id: "community-pulse", name: "Community Pulse Feed" },
  { id: "new-report", name: "New Community Report" },
  { id: "report-detail", name: "Community Report Detail" },
  { id: "emergency", name: "Emergency & Shelters" },
  { id: "shelter-detail", name: "Shelter Detail" },
  { id: "flood-ready", name: "FloodReady" },
  { id: "guide", name: "FloodReady Guide & Checklist" },
  { id: "quiz", name: "FloodReady Quiz" },
  { id: "flood-memory", name: "Flood Memory" },
  { id: "past-incident", name: "Past Incident Detail" },
  { id: "community-action", name: "Community Action / HealLoop" },
  { id: "activity-detail", name: "Activity Detail" },
  { id: "organise-activity", name: "Organise an Activity" },
  { id: "offline", name: "Offline" },
  { id: "settings", name: "Settings & About" },
];

const screenIds = new Set(screens.map((item) => item.id));
const entryScreens = new Set<ScreenId>(["welcome", "demo-sign-in", "set-area"]);
const rootScreens = new Set<ScreenId>(["home", "map", "circle", "help", "more"]);

const areas = [
  {
    name: "Batu Belah, Klang",
    short: "Batu Belah",
    meta: "Riverside neighbourhood · Sample area",
    pin: { x: 196, y: 410 },
  },
  {
    name: "Meru, Klang",
    short: "Meru",
    meta: "North of Klang town · Sample area",
    pin: { x: 250, y: 250 },
  },
  {
    name: "Pandamaran, Klang",
    short: "Pandamaran",
    meta: "Near Port Klang · Sample area",
    pin: { x: 300, y: 560 },
  },
];

const requestTypes = [
  { label: "Food", icon: "food" },
  { label: "Clothing", icon: "shirt" },
  { label: "Temporary accommodation", icon: "shelter" },
  { label: "Clean-up", icon: "broom" },
  { label: "Evacuation support", icon: "route" },
];

const guides: Record<
  Stage,
  { label: string; short: string; icon: string; tipTitle: string; tip: string; items: string[] }
> = {
  before: {
    label: "Before flooding",
    short: "Before",
    icon: "users",
    tipTitle: "Choose a family meeting point",
    tip: "Pick a familiar place outside the flood-prone area and make sure everyone knows it.",
    items: [
      "Save emergency contacts",
      "Choose a family meeting point",
      "Prepare a small go-bag",
      "Know the nearest sample shelter",
    ],
  },
  during: {
    label: "During flooding",
    short: "During",
    icon: "alert",
    tipTitle: "Move to higher ground early",
    tip: "If you are told to leave, go before water reaches your home. Do not wait for it to rise.",
    items: [
      "Switch off power at the main switch if it is safe",
      "Move documents and medicine upstairs",
      "Avoid walking or driving through floodwater",
      "Check in with your Family Circle",
    ],
  },
  after: {
    label: "After flooding",
    short: "After",
    icon: "history",
    tipTitle: "Return only when it is safe",
    tip: "Wait for the all-clear, then check for damage before you switch the power back on.",
    items: [
      "Wait for the official all-clear",
      "Photograph damage for your records",
      "Wear boots and gloves when cleaning",
      "Report blocked drains in Community Pulse",
    ],
  },
};

const quiz = [
  {
    icon: "road",
    question: "What should you do when water covers the road ahead?",
    answers: [
      "Drive through slowly",
      "Turn around and use another route",
      "Follow the car in front",
    ],
    correct: 1,
    explanation:
      "Floodwater can hide road damage and get deeper quickly. Turn around and choose another route.",
  },
  {
    icon: "book",
    question: "What belongs in a small flood go-bag?",
    answers: [
      "Documents, torch, water, and medicine",
      "Only your phone",
      "Spare furniture cushions",
    ],
    correct: 0,
    explanation: "Keep essentials light and ready so you can leave quickly.",
  },
  {
    icon: "shelter",
    question: "When is it safe to return home after a flood?",
    answers: [
      "As soon as the rain stops",
      "When officials say it is safe",
      "When your neighbours return",
    ],
    correct: 1,
    explanation:
      "Water and power hazards can remain after the rain stops. Wait for the official all-clear.",
  },
];

function reducer(state: DemoState, action: Action): DemoState {
  if (action.type === "reset") return initialState;
  if (action.type === "toggle-check") {
    const list = [...state.checks[action.stage]];
    list[action.index] = !list[action.index];
    return { ...state, checks: { ...state.checks, [action.stage]: list } };
  }
  return { ...state, ...action.value };
}

function loadState(value: DemoState): DemoState {
  try {
    return { ...value, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return value;
  }
}

function playTone() {
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.7);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.75);
  } catch {
    // Audio is optional in the prototype.
  }
}

/* ---------- Shared components ---------- */

function Simulation() {
  return (
    <span className="simulation">
      <span aria-hidden="true" />
      Simulation
    </span>
  );
}

function StatusBadge({ tone, icon, children }: { tone: Tone; icon: string; children: ReactNode }) {
  return (
    <span className={`status status-${tone}`}>
      <Icon name={icon} size={14} stroke={2.2} />
      {children}
    </span>
  );
}

type NavLinkProps = { to: ScreenId; onNavigate?: () => void } & Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
>;

function NavLink({ to, onNavigate, onClick, children, ...rest }: NavLinkProps) {
  return (
    <a
      href={`#${to}`}
      {...rest}
      onClick={(event) => {
        onNavigate?.();
        onClick?.(event);
      }}
    >
      {children}
    </a>
  );
}

function ButtonLink({
  to,
  children,
  variant = "primary",
  icon,
  onNavigate,
}: {
  to: ScreenId;
  children: ReactNode;
  variant?: "primary" | "secondary" | "quiet";
  icon?: string;
  onNavigate?: () => void;
}) {
  return (
    <NavLink to={to} className={`button button-${variant}`} onNavigate={onNavigate}>
      {icon && <Icon name={icon} />}
      {children}
    </NavLink>
  );
}

function AppHeader({
  title,
  back,
  action,
  twin = false,
}: {
  title: string;
  back?: () => void;
  action?: ReactNode;
  twin?: boolean;
}) {
  return (
    <header className={`app-header ${twin ? "app-header-twin" : ""}`}>
      {back ? (
        <button className="icon-button" onClick={back} aria-label="Go back">
          <Icon name="back" />
        </button>
      ) : (
        <div className="brand-mini">
          <img src="/assets/alurtwin-symbol.webp" alt="AlurTwin" />
        </div>
      )}
      <h1>{title}</h1>
      <div className="header-action">{action}</div>
    </header>
  );
}

const tabs: { id: ScreenId; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "map", label: "Map", icon: "map" },
  { id: "circle", label: "Circle", icon: "users" },
  { id: "help", label: "Help", icon: "help" },
  { id: "more", label: "More", icon: "more" },
];

const tabOwner: Partial<Record<ScreenId, ScreenId>> = {
  alerts: "home",
  "alert-detail": "home",
  "map-feature": "map",
  "journey-review": "map",
  "update-status": "circle",
  "manage-circle": "circle",
  "new-request": "help",
  "request-tracker": "help",
};

function BottomTabs({ active }: { active: ScreenId }) {
  const owner = tabOwner[active] ?? (rootScreens.has(active) ? active : "more");
  return (
    <nav className="bottom-tabs" aria-label="Primary">
      {tabs.map((tab) => (
        <NavLink
          key={tab.id}
          to={tab.id}
          className={owner === tab.id ? "active" : ""}
          aria-current={owner === tab.id ? "page" : undefined}
        >
          <Icon name={tab.icon} size={20} stroke={owner === tab.id ? 2.3 : 1.8} />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function Screen({
  children,
  tabs = true,
  className = "",
}: {
  children: ReactNode;
  tabs?: boolean;
  className?: string;
}) {
  return (
    <main className={`screen ${tabs ? "with-tabs" : ""} ${className}`} tabIndex={-1}>
      {children}
    </main>
  );
}

function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {action}
    </div>
  );
}

function ListRow({
  icon,
  title,
  meta,
  to,
  badge,
  onNavigate,
}: {
  icon: string;
  title: string;
  meta?: string;
  to?: ScreenId;
  badge?: ReactNode;
  onNavigate?: () => void;
}) {
  const content = (
    <>
      <span className="row-icon">
        <Icon name={icon} />
      </span>
      <span className="row-copy">
        <strong>{title}</strong>
        {meta && <small>{meta}</small>}
      </span>
      {badge}
      {to && (
        <span className="row-chevron">
          <Icon name="chevron" size={18} />
        </span>
      )}
    </>
  );
  return to ? (
    <NavLink to={to} className="list-row" onNavigate={onNavigate}>
      {content}
    </NavLink>
  ) : (
    <div className="list-row">{content}</div>
  );
}

function QuickAction({ icon, label, to }: { icon: string; label: string; to: ScreenId }) {
  return (
    <NavLink to={to} className="quick-action">
      <span>
        <Icon name={icon} />
      </span>
      <strong>{label}</strong>
    </NavLink>
  );
}

type TimelineKind = "report" | "sensor" | "ai" | "field";

function Timeline({
  incident,
  include = ["report", "sensor", "ai", "field"],
}: {
  incident: Incident;
  include?: TimelineKind[];
}) {
  const items: {
    kind: TimelineKind;
    time: string;
    title: string;
    body: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      kind: "report",
      time: "7:30 PM MYT",
      title: "Community report",
      body: "Water seen across one lane near the community hall.",
      icon: "report",
      tone: "advisory",
    },
    {
      kind: "sensor",
      time: "7:32 PM MYT",
      title: "Sensor reading",
      body: "Water level at S-04 rose to 0.84 m and is still rising.",
      icon: "sensor",
      tone: "neutral",
    },
    {
      kind: "ai",
      time: "7:32 PM MYT",
      title: "AI-assisted observation · Unverified",
      body: "A proposed CCTV check flagged possible water on the road for review.",
      icon: "alert",
      tone: "advisory",
    },
    {
      kind: "field",
      time: "7:42 PM MYT",
      title: "Field confirmation",
      body: "A field team confirmed the closure in both directions. Road status updated.",
      icon: "barrier",
      tone: "urgent",
    },
  ];
  const visible = items.filter(
    (item) => include.includes(item.kind) && (item.kind !== "field" || incident === "closed"),
  );
  return (
    <ol className="timeline">
      {visible.map((item) => (
        <li className="timeline-item" key={item.kind}>
          <span className={`timeline-dot ${item.tone}`}>
            <Icon name={item.icon} size={16} />
          </span>
          <div>
            <time>{item.time}</time>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
          </div>
        </li>
      ))}
      {incident === "review" && include.includes("field") && (
        <li className="timeline-item pending">
          <span className="timeline-dot">
            <Icon name="clock" size={16} />
          </span>
          <div>
            <time>Waiting</time>
            <strong>Field confirmation</strong>
            <p>A field team has not confirmed this yet. The road stays under review.</p>
          </div>
        </li>
      )}
    </ol>
  );
}

function ProgressSteps({ active }: { active: number }) {
  return (
    <ol className="progress-steps">
      {["Received", "Under review", "Assigned", "Completed"].map((label, index) => (
        <li
          className={index <= active ? "done" : ""}
          key={label}
          aria-current={index === active ? "step" : undefined}
        >
          <span>{index < active ? <Icon name="check" size={14} stroke={2.5} /> : index + 1}</span>
          <small>{label}</small>
        </li>
      ))}
    </ol>
  );
}

/* ---------- App ---------- */

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState, loadState);
  const initialHash = window.location.hash.slice(1) as ScreenId;
  const [screen, setScreen] = useState<ScreenId>(
    screenIds.has(initialHash) ? initialHash : "welcome",
  );
  const screenRef = useRef(screen);
  const history = useRef<ScreenId[]>([]);
  const goingBack = useRef(false);
  const firstRender = useRef(true);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [mapList, setMapList] = useState<"map" | "list">("map");
  const [layers, setLayers] = useState<MapLayers>(allLayers);
  const [legendOpen, setLegendOpen] = useState(true);
  const [featureType, setFeatureType] = useState<Exclude<MapFeature, "shelter">>("road");
  const [areaChoice, setAreaChoice] = useState(state.area);
  const [setupStep, setSetupStep] = useState<1 | 2>(1);
  const [areaQuery, setAreaQuery] = useState("");
  const [locationStep, setLocationStep] = useState<"idle" | "asking" | "allowed" | "declined">(
    "idle",
  );
  const [origin, setOrigin] = useState("Batu Belah Community Hall");
  const [destination, setDestination] = useState("Klang Sentral");
  const [showAlt, setShowAlt] = useState(false);
  const [statusChoice, setStatusChoice] = useState<Exclude<CircleStatus, null>>("okay");
  const [statusNote, setStatusNote] = useState("");
  const [removeConfirm, setRemoveConfirm] = useState(false);
  const [people, setPeople] = useState("3");
  const [peopleError, setPeopleError] = useState(false);
  const [reportCategory, setReportCategory] = useState("Flooded road");
  const [guideStage, setGuideStage] = useState<Stage>("before");
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [activityStep, setActivityStep] = useState<"edit" | "preview" | "submitted">("edit");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    document.documentElement.dataset.textSize = state.largeText ? "large" : "default";
  }, [state]);

  useEffect(() => {
    const update = () => {
      const next = window.location.hash.slice(1) as ScreenId;
      if (!screenIds.has(next)) return;
      if (!goingBack.current && screenRef.current !== next) history.current.push(screenRef.current);
      goingBack.current = false;
      screenRef.current = next;
      setScreen(next);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  // Move focus to the new screen so keyboard and screen reader users land at the top.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.querySelector<HTMLElement>(".phone-frame main")?.focus({ preventScroll: true });
  }, [screen]);

  const go = (to: ScreenId) => {
    window.location.hash = to;
  };
  const back = () => {
    let previous = history.current.pop();
    while (previous === screenRef.current) previous = history.current.pop();
    const target = previous ?? "home";
    if (target === screenRef.current) return;
    goingBack.current = true;
    window.location.hash = target;
  };
  const notify = (message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  };
  const patch = (value: Partial<DemoState>) => dispatch({ type: "patch", value });

  const inBatuBelah = state.area.startsWith("Batu Belah");
  const inc: Incident = inBatuBelah ? state.incident : "quiet";
  const closed = inc === "closed";
  const quiet = inc === "quiet";
  const tone: Tone = closed ? "urgent" : quiet ? "resolved" : "advisory";
  const statusIcon = closed ? "barrier" : quiet ? "check" : "alert";
  const statusText = closed
    ? "Road closed · Field confirmed"
    : quiet
      ? "All mapped roads open"
      : "Under review";
  const updated = closed ? "7:42 PM MYT" : quiet ? "6:55 PM MYT" : "7:32 PM MYT";
  const areaShort = state.area.split(",")[0];
  const allChecks = [...state.checks.before, ...state.checks.during, ...state.checks.after];
  const checksDone = allChecks.filter(Boolean).length;
  const header = (title: string, action?: ReactNode, twin = false) => (
    <AppHeader
      title={title}
      back={rootScreens.has(screen) ? undefined : back}
      action={action}
      twin={twin}
    />
  );
  const openFeature = (feature: MapFeature) => {
    if (feature === "shelter") {
      go("shelter-detail");
      return;
    }
    setFeatureType(feature);
    go("map-feature");
  };

  let content: ReactNode;

  switch (screen) {
    case "welcome":
      content = (
        <Screen tabs={false} className="entry-screen">
          <div className="welcome-logo">
            <img src="/assets/alurtwin-logo-full.webp" alt="AlurTwin digital twin" />
          </div>
          <div className="entry-copy">
            <Simulation />
            <h1>Local flood alerts and road updates</h1>
            <p>Prepare, respond, and recover with fictional updates for Batu Belah, Klang.</p>
          </div>
          <div className="entry-actions">
            <ButtonLink to="set-area">
              Get started <Icon name="arrow" />
            </ButtonLink>
            <ButtonLink to="demo-sign-in" variant="secondary">
              Sign in to demo
            </ButtonLink>
            <ButtonLink to="emergency" variant="quiet" icon="shelter">
              Emergency & shelters
            </ButtonLink>
          </div>
          <p className="prototype-note">ICT554 academic prototype · No live emergency data</p>
        </Screen>
      );
      break;

    case "demo-sign-in":
      content = (
        <Screen tabs={false}>
          {header("Demo sign-in")}
          <div className="content entry-form">
            <h2 className="screen-title">Continue with a sample resident</h2>
            <div className="profile-card">
              <div className="avatar">NA</div>
              <div>
                <strong>Nur Aisyah</strong>
                <span>Resident · Batu Belah, Klang</span>
              </div>
              <StatusBadge tone="neutral" icon="shield">
                Fictional
              </StatusBadge>
            </div>
            <div className="notice">
              <Icon name="lock" />
              <div>
                <strong>No real details needed</strong>
                <p>This prototype uses sample data and stores nothing about you.</p>
              </div>
            </div>
            <div className="button-stack">
              <button
                className="button button-primary"
                onClick={() => {
                  patch({ signedIn: true });
                  go("home");
                }}
              >
                Continue as demo resident
              </button>
              <ButtonLink to="set-area" variant="secondary">
                Set up my area first
              </ButtonLink>
            </div>
          </div>
        </Screen>
      );
      break;

    case "set-area": {
      const chosen = areas.find((area) => area.name === areaChoice) ?? areas[0];
      const query = areaQuery.trim().toLowerCase();
      const matches = areas.filter((area) => area.name.toLowerCase().includes(query));
      content =
        setupStep === 1 ? (
          <Screen tabs={false} className="setup-screen">
            <AppHeader
              title="Set your area"
              back={back}
              action={<span className="step-count">Step 1 of 2</span>}
            />
            <div className="setup-map">
              <MapArt
                incident="quiet"
                variant="compact"
                layers={noLayers}
                pin={{ ...chosen.pin, label: chosen.short }}
              />
            </div>
            <div className="content setup-body">
              <div className="setup-intro">
                <h2 className="screen-title">Where should we watch for flooding?</h2>
                <p>
                  We’ll send flood warnings and road updates for this area. You can change it later
                  in Settings.
                </p>
              </div>

              <div className="location-card">
                <span className="location-icon">
                  <Icon name="locate" size={22} />
                </span>
                <div>
                  <strong>Use my current location</strong>
                  <small>
                    {locationStep === "allowed"
                      ? "Found: Batu Belah, Klang (sample)"
                      : locationStep === "declined"
                        ? "Location is off. Choose an area below."
                        : "Finds the nearest sample area"}
                  </small>
                </div>
                {locationStep === "allowed" ? (
                  <StatusBadge tone="resolved" icon="check">
                    On
                  </StatusBadge>
                ) : (
                  <button className="small-button" onClick={() => setLocationStep("asking")}>
                    {locationStep === "declined" ? "Try again" : "Use"}
                  </button>
                )}
              </div>

              {locationStep === "asking" && (
                <div
                  className="permission-card"
                  role="alertdialog"
                  aria-labelledby="permission-title"
                  aria-describedby="permission-body"
                >
                  <strong id="permission-title">Allow AlurTwin to use your location?</strong>
                  <p id="permission-body">
                    This is a preview. The demo never reads your real location.
                  </p>
                  <div className="button-row">
                    <button
                      className="button button-secondary"
                      onClick={() => setLocationStep("declined")}
                    >
                      Don’t allow
                    </button>
                    <button
                      className="button button-primary"
                      onClick={() => {
                        setAreaChoice(areas[0].name);
                        setAreaQuery("");
                        setLocationStep("allowed");
                      }}
                    >
                      Allow
                    </button>
                  </div>
                </div>
              )}

              <div className="setup-divider" aria-hidden="true">
                <span>or choose an area</span>
              </div>

              <label className="area-search">
                <Icon name="search" />
                <span className="sr-only">Search sample areas</span>
                <input
                  type="search"
                  placeholder="Search sample areas"
                  value={areaQuery}
                  onChange={(e) => setAreaQuery(e.target.value)}
                  autoComplete="off"
                />
              </label>

              <fieldset className="area-list">
                <legend className="sr-only">Sample areas</legend>
                {matches.map((area) => (
                  <label
                    className={`area-option ${areaChoice === area.name ? "selected" : ""}`}
                    key={area.name}
                  >
                    <input
                      type="radio"
                      name="area"
                      value={area.name}
                      checked={areaChoice === area.name}
                      onChange={() => setAreaChoice(area.name)}
                    />
                    <span className="area-option-icon">
                      <Icon name="pin" />
                    </span>
                    <span className="area-option-copy">
                      <strong>{area.name}</strong>
                      <small>{area.meta}</small>
                    </span>
                    <span className="area-radio" aria-hidden="true" />
                  </label>
                ))}
                {matches.length === 0 && (
                  <div className="empty-inline">
                    <Icon name="search" />
                    <div>
                      <strong>No sample areas match “{areaQuery}”</strong>
                      <p>Try Batu Belah, Meru, or Pandamaran.</p>
                      <button className="text-link" onClick={() => setAreaQuery("")}>
                        Clear search
                      </button>
                    </div>
                  </div>
                )}
              </fieldset>
            </div>
            <div className="setup-footer">
              <button className="button button-primary" onClick={() => setSetupStep(2)}>
                Continue with {chosen.short}
                <Icon name="arrow" />
              </button>
            </div>
          </Screen>
        ) : (
          <Screen tabs={false} className="setup-screen">
            <AppHeader
              title="Flood alerts"
              back={() => setSetupStep(1)}
              action={<span className="step-count">Step 2 of 2</span>}
            />
            <div className="content setup-body">
              <div className="alert-preview" aria-label="Example notification">
                <span className="alert-preview-tag">Example alert</span>
                <div className="notification">
                  <img src="/assets/alurtwin-symbol.webp" alt="" />
                  <div>
                    <div className="notification-head">
                      <strong>AlurTwin</strong>
                      <time>now</time>
                    </div>
                    <strong>Flood warning · {chosen.short}</strong>
                    <p>Water is rising near your area. Avoid low roads and check the map.</p>
                  </div>
                </div>
              </div>
              <div className="setup-intro">
                <h2 className="screen-title">Get flood alerts for {chosen.short}?</h2>
                <p>Optional. Turn them off any time in Settings.</p>
              </div>
              <ul className="benefit-list">
                <li>
                  <span>
                    <Icon name="water" />
                  </span>
                  Warnings when water levels rise
                </li>
                <li>
                  <span>
                    <Icon name="road" />
                  </span>
                  Road closures and reopenings
                </li>
                <li>
                  <span>
                    <Icon name="shield" />
                  </span>
                  Reminders to stay prepared
                </li>
              </ul>
              <p className="fine-print">
                Simulated for this academic prototype. No real notifications are sent.
              </p>
            </div>
            <div className="setup-footer">
              <button
                className="button button-primary"
                onClick={() => {
                  patch({ area: chosen.name, signedIn: true, notifications: true });
                  setSetupStep(1);
                  notify(`Alerts on for ${chosen.name}.`);
                  go("home");
                }}
              >
                <Icon name="bell" />
                Turn on flood alerts
              </button>
              <button
                className="button button-quiet"
                onClick={() => {
                  patch({ area: chosen.name, signedIn: true, notifications: false });
                  setSetupStep(1);
                  notify(`Area saved: ${chosen.name}.`);
                  go("home");
                }}
              >
                Not now
              </button>
            </div>
          </Screen>
        );
      break;
    }

    case "home":
      content = (
        <Screen className="home-screen">
          <section className="situation-hero">
            <MapArt
              incident={inc}
              variant="hero"
              onSelect={(feature) =>
                feature === "shelter" ? go("shelter-detail") : go(quiet ? "map" : "alert-detail")
              }
            />
            <div className="hero-top">
              <div>
                <Simulation />
                <span className="eyebrow">{state.area}</span>
                <h1>
                  {closed
                    ? "Jalan Batu Belah is closed"
                    : quiet
                      ? `No flood alerts in ${areaShort}`
                      : "Jalan Batu Belah under review"}
                </h1>
                <p>Updated {updated}</p>
              </div>
              <NavLink
                to="alerts"
                className="hero-icon"
                aria-label={quiet ? "Alerts and reminders" : "Alerts and reminders, 1 unread"}
              >
                <Icon name="bell" />
                {!quiet && <span className="badge-dot" aria-hidden="true" />}
              </NavLink>
            </div>
          </section>
          <div className="home-sheet">
            <div className="incident-summary">
              <StatusBadge tone={tone} icon={statusIcon}>
                {statusText}
              </StatusBadge>
              <p>
                {closed
                  ? "Use another road and allow extra travel time."
                  : quiet
                    ? "No active warnings. A good time to check your FloodReady list."
                    : "Water may cover one lane. Avoid the area while reports are checked."}
              </p>
              <NavLink to={quiet ? "flood-ready" : "alert-detail"} className="inline-link">
                {quiet ? "Review your FloodReady list" : "View alert details"}
                <Icon name="arrow" size={16} />
              </NavLink>
            </div>
            <SectionTitle title="What do you need?" />
            <div className="quick-grid">
              <QuickAction icon="report" label="Report flooding" to="new-report" />
              <QuickAction icon="check" label="Check in" to="update-status" />
              <QuickAction icon="help" label="Request help" to="new-request" />
              <QuickAction icon="shelter" label="Shelters" to="emergency" />
            </div>
            <div className="two-cards">
              <NavLink to="circle" className="mini-card">
                <span className="mini-icon green">
                  <Icon name="users" />
                </span>
                <strong>Family Circle</strong>
                <small>{state.circleStatus ? "Your status is shared" : "2 of 3 checked in"}</small>
              </NavLink>
              <NavLink to="flood-ready" className="mini-card">
                <span className="mini-icon blue">
                  <Icon name="shield" />
                </span>
                <strong>FloodReady</strong>
                <small>
                  {checksDone} of {allChecks.length} steps done
                </small>
              </NavLink>
            </div>
          </div>
        </Screen>
      );
      break;

    case "alerts":
      content = (
        <Screen>
          {header(
            "Alerts & reminders",
            <button
              className="icon-button"
              aria-label="Notification settings"
              onClick={() => go("settings")}
            >
              <Icon name="settings" />
            </button>,
          )}
          <div className="content">
            <SectionTitle title="Local updates" action={<small>{state.area}</small>} />
            {quiet ? (
              <div className="empty-inline">
                <Icon name="bell" />
                <div>
                  <strong>No active flood alerts</strong>
                  <p>New warnings and road updates for {areaShort} will appear here.</p>
                  <NavLink to="settings">Review notification settings</NavLink>
                </div>
              </div>
            ) : (
              <div className="list-card">
                <ListRow
                  icon={statusIcon}
                  title={closed ? "Jalan Batu Belah is closed" : "Jalan Batu Belah under review"}
                  meta={`${closed ? "Field team" : "Community and sensor"} · ${updated} · Unread`}
                  to="alert-detail"
                  badge={
                    <StatusBadge tone={tone} icon={statusIcon}>
                      {closed ? "Closed" : "Review"}
                    </StatusBadge>
                  }
                />
                <ListRow
                  icon="sensor"
                  title="Water level rising at S-04"
                  meta="Sensor reading · 7:32 PM MYT · Read"
                  to="alert-detail"
                />
              </div>
            )}
            <SectionTitle title="Preparedness reminders" />
            <div className="list-card">
              <ListRow
                icon="users"
                title="Review your family meeting point"
                meta="FloodReady · Saved area"
                to="guide"
                onNavigate={() => setGuideStage("before")}
              />
              <ListRow
                icon="offline"
                title="Save shelters for offline use"
                meta="Emergency & shelters · Read"
                to="emergency"
              />
            </div>
          </div>
        </Screen>
      );
      break;

    case "alert-detail":
      content = quiet ? (
        <Screen>
          {header("Alert detail")}
          <div className="content">
            <div className="empty-inline">
              <Icon name="check" />
              <div>
                <strong>No active alert for {areaShort}</strong>
                <p>The last Jalan Batu Belah closure is kept in Flood Memory.</p>
                <NavLink to="flood-memory">Open Flood Memory</NavLink>
              </div>
            </div>
          </div>
        </Screen>
      ) : (
        <Screen className="detail-twin">
          <section className="detail-hero">
            <MapArt incident={inc} variant="detail" onSelect={openFeature} />
            {header("Alert detail", <Simulation />, true)}
          </section>
          <div className="detail-sheet">
            <StatusBadge tone={tone} icon={statusIcon}>
              {statusText}
            </StatusBadge>
            <h2>{closed ? "Jalan Batu Belah is closed" : "Jalan Batu Belah under review"}</h2>
            <p className="affected">
              <Icon name="pin" size={16} />
              Between Jalan Sungai and Jalan Sentosa · Updated {updated}
            </p>
            <div className="advice-card">
              <strong>What you can do</strong>
              <p>
                {closed
                  ? "Use another road and allow extra travel time. Do not drive through floodwater."
                  : "Avoid the affected lane if you can. Check back for a field update."}
              </p>
            </div>
            <div className="button-row">
              <ButtonLink to="map" icon="map">
                View on map
              </ButtonLink>
              <button
                className="button button-secondary"
                onClick={() => {
                  notify("Alert shared with your Circle (simulated).");
                  go("circle");
                }}
              >
                <Icon name="users" />
                Share alert
              </button>
            </div>
            <SectionTitle title="What changed" />
            <Timeline incident={inc} />
          </div>
        </Screen>
      );
      break;

    case "map":
      content = (
        <Screen className="map-screen">
          {mapList === "map" ? (
            <MapArt incident={inc} variant="full" layers={layers} onSelect={openFeature} />
          ) : (
            <div className="map-list-view">
              <Simulation />
              <h2 className="screen-title">Road conditions</h2>
              <p>Latest reports for {state.area}. Conditions can change.</p>
              <div className="list-card">
                <ListRow
                  icon="road"
                  title="Jalan Batu Belah"
                  meta={`${statusText} · ${updated}`}
                  to={quiet ? undefined : "map-feature"}
                  onNavigate={() => setFeatureType("road")}
                  badge={
                    <StatusBadge tone={tone} icon={statusIcon}>
                      {closed ? "Closed" : quiet ? "Open" : "Review"}
                    </StatusBadge>
                  }
                />
                <ListRow
                  icon="road"
                  title="Jalan Sungai"
                  meta="No current reports · 7:20 PM MYT"
                  badge={
                    <StatusBadge tone="resolved" icon="check">
                      Open
                    </StatusBadge>
                  }
                />
                <ListRow
                  icon="road"
                  title="Persiaran Batu Belah"
                  meta="No update since 6:55 PM MYT"
                  badge={
                    <StatusBadge tone="neutral" icon="clock">
                      Unknown
                    </StatusBadge>
                  }
                />
                <ListRow
                  icon="sensor"
                  title="Water sensor S-04"
                  meta={quiet ? "0.31 m · Steady · 6:55 PM MYT" : "0.84 m · Rising · 7:32 PM MYT"}
                  to="map-feature"
                  onNavigate={() => setFeatureType("sensor")}
                />
                <ListRow
                  icon="shelter"
                  title="Batu Belah Community Hall"
                  meta="Sample shelter · Opening confirmed"
                  to="shelter-detail"
                />
              </div>
            </div>
          )}
          <div className="map-toolbar">
            <label className="map-search">
              <Icon name="search" />
              <span className="sr-only">Search area</span>
              <input type="search" defaultValue="Batu Belah, Klang" autoComplete="off" />
            </label>
            <button
              className="icon-button light"
              aria-label="Recentre map on Batu Belah"
              onClick={() => {
                setMapList("map");
                notify("Map centred on Batu Belah, Klang.");
              }}
            >
              <Icon name="locate" />
            </button>
          </div>
          <div className="map-switch" role="group" aria-label="Display">
            <button aria-pressed={mapList === "map"} onClick={() => setMapList("map")}>
              <Icon name="map" size={16} />
              Map
            </button>
            <button aria-pressed={mapList === "list"} onClick={() => setMapList("list")}>
              <Icon name="list" size={16} />
              List
            </button>
          </div>
          {mapList === "map" && (
            <>
              <div className="filter-strip" role="group" aria-label="Map layers">
                {(
                  [
                    ["flood", "Flood areas"],
                    ["roads", "Road status"],
                    ["sensors", "Sensors"],
                    ["reports", "Reports"],
                    ["shelters", "Shelters"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    aria-pressed={layers[key]}
                    onClick={() => setLayers((current) => ({ ...current, [key]: !current[key] }))}
                  >
                    {layers[key] && <Icon name="check" size={14} stroke={2.4} />}
                    {label}
                  </button>
                ))}
              </div>
              <div className={`map-legend ${legendOpen ? "open" : ""}`}>
                <button
                  aria-expanded={legendOpen}
                  aria-controls="map-key"
                  onClick={() => setLegendOpen((open) => !open)}
                >
                  Map key
                  <Icon name="chevronDown" size={16} />
                </button>
                {legendOpen && (
                  <ul id="map-key">
                    <li>
                      <i className="key key-flood" />
                      Flood area
                    </li>
                    <li>
                      <i className="key key-closed" />
                      Road closed
                    </li>
                    <li>
                      <i className="key key-review" />
                      Under review
                    </li>
                    <li>
                      <i className="key key-sensor" />
                      Sensor
                    </li>
                    <li>
                      <i className="key key-report" />
                      Report
                    </li>
                    <li>
                      <i className="key key-shelter" />
                      Shelter
                    </li>
                    <li>
                      <i className="key key-drain" />
                      Drain
                    </li>
                  </ul>
                )}
              </div>
            </>
          )}
          <div className="map-sheet-peek">
            <span className="sheet-handle" aria-hidden="true" />
            <div>
              <StatusBadge tone={tone} icon={statusIcon}>
                {statusText}
              </StatusBadge>
              <h2>{quiet ? state.area : "Jalan Batu Belah"}</h2>
              <time>Updated {updated}</time>
            </div>
            {quiet ? (
              <button className="button button-secondary" onClick={() => setMapList("list")}>
                Road list
              </button>
            ) : (
              <ButtonLink
                to="map-feature"
                variant="secondary"
                onNavigate={() => setFeatureType("road")}
              >
                Road details
              </ButtonLink>
            )}
          </div>
        </Screen>
      );
      break;

    case "map-feature":
      content = (
        <Screen className="map-feature-screen">
          <div className="feature-map">
            <MapArt incident={inc} variant="feature" onSelect={openFeature} />
            {header("Map detail", <Simulation />, true)}
          </div>
          <section className="bottom-sheet-static" aria-labelledby="feature-title">
            <span className="sheet-handle" aria-hidden="true" />
            <div className="feature-tabs" role="group" aria-label="Feature type">
              {(["road", "sensor", "report"] as const).map((type) => (
                <button
                  key={type}
                  aria-pressed={featureType === type}
                  onClick={() => setFeatureType(type)}
                >
                  {type === "road" ? "Road" : type === "sensor" ? "Sensor" : "Report"}
                </button>
              ))}
            </div>
            {featureType === "road" && (
              <>
                <StatusBadge tone={tone} icon={statusIcon}>
                  {statusText}
                </StatusBadge>
                <h2 id="feature-title">Jalan Batu Belah</h2>
                <dl className="details-list">
                  <div>
                    <dt>Source</dt>
                    <dd>
                      {closed
                        ? "Field team confirmation"
                        : quiet
                          ? "No current reports"
                          : "Community report and sensor"}
                    </dd>
                  </div>
                  <div>
                    <dt>Updated</dt>
                    <dd className="mono">{updated}</dd>
                  </div>
                </dl>
                <ButtonLink to="journey-review" icon="route">
                  Review my journey
                </ButtonLink>
              </>
            )}
            {featureType === "sensor" && (
              <>
                <StatusBadge tone="neutral" icon="sensor">
                  Sensor reading · Simulated
                </StatusBadge>
                <h2 id="feature-title">Water sensor S-04</h2>
                <div className="metric-row">
                  <strong>
                    {quiet ? "0.31" : "0.84"} <small>m</small>
                  </strong>
                  <span>{quiet ? "Steady" : "↑ Rising"}</span>
                  <time>{quiet ? "6:55 PM MYT" : "7:32 PM MYT"}</time>
                </div>
                <p className="lede">Water level above the drain floor near Jalan Batu Belah.</p>
              </>
            )}
            {featureType === "report" && (
              <>
                <StatusBadge tone="advisory" icon="report">
                  Community report · Under review
                </StatusBadge>
                <h2 id="feature-title">Flooded road</h2>
                <p className="lede">Water across one lane · Approximate location · 7:30 PM MYT</p>
                <ButtonLink to="report-detail" variant="secondary">
                  Open report
                </ButtonLink>
              </>
            )}
          </section>
        </Screen>
      );
      break;

    case "journey-review": {
      const altUnavailable = destination.startsWith("Pandamaran");
      content = (
        <Screen>
          {header("Journey review", <Simulation />)}
          <div className="content">
            <div className="route-fields">
              <label className="field">
                <span>From</span>
                <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
                  <option>Batu Belah Community Hall</option>
                  <option>Klinik Batu Belah</option>
                </select>
              </label>
              <label className="field">
                <span>To</span>
                <select
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    setShowAlt(false);
                  }}
                >
                  <option>Klang Sentral</option>
                  <option>Pandamaran</option>
                </select>
              </label>
            </div>
            <div className="route-map">
              <MapArt incident={inc} variant="compact" showAlt={showAlt && !altUnavailable} />
            </div>
            <div className={`route-card ${closed ? "affected" : ""}`}>
              <StatusBadge tone={tone} icon={statusIcon}>
                {closed
                  ? "Affected · Road closed"
                  : quiet
                    ? "No current reports"
                    : "Affected · Under review"}
              </StatusBadge>
              <h3>Usual route · 18 min</h3>
              <p>
                {quiet
                  ? "Uses Jalan Batu Belah. No reports on this route."
                  : `Uses Jalan Batu Belah between Jalan Sungai and Jalan Sentosa, ${closed ? "closed since" : "under review since"} ${updated}.`}
              </p>
            </div>
            {altUnavailable ? (
              <div className="route-card">
                <StatusBadge tone="neutral" icon="clock">
                  Alternative unavailable
                </StatusBadge>
                <h3>Not enough road information</h3>
                <p>
                  The demo has no recent reports for roads near Pandamaran. Check the road list
                  before you travel.
                </p>
                <button
                  className="button button-secondary"
                  onClick={() => {
                    setMapList("list");
                    go("map");
                  }}
                >
                  Open road list
                </button>
              </div>
            ) : (
              <div className="route-card">
                <StatusBadge tone="neutral" icon="route">
                  Illustrative alternative
                </StatusBadge>
                <h3>Via Jalan Sungai · 26 min</h3>
                <p>
                  Jalan Sungai: no reports, updated 7:20 PM MYT. Persiaran Batu Belah:{" "}
                  <strong>unknown</strong>, no update since 6:55 PM MYT.
                </p>
                <button
                  className="button button-secondary"
                  aria-pressed={showAlt}
                  onClick={() => setShowAlt((value) => !value)}
                >
                  <Icon name="route" />
                  {showAlt ? "Hide alternative route" : "Preview alternative route"}
                </button>
              </div>
            )}
            <p className="fine-print">
              Route previews are illustrative. They depend on the latest reports and are not a
              guarantee of safety.
            </p>
          </div>
        </Screen>
      );
      break;
    }

    case "circle": {
      const members = [
        {
          name: "Amir Rahman",
          initials: "AR",
          status: "I’m okay · 7:36 PM MYT",
          recent: true,
          color: "coral",
        },
        {
          name: "Siti Mariam",
          initials: "SM",
          status: "No recent check-in",
          recent: false,
          color: "blue",
        },
      ].filter((member) => !(state.removed && member.name === "Siti Mariam"));
      const myStatus =
        state.circleStatus === "okay"
          ? "I’m okay"
          : state.circleStatus === "evacuating"
            ? "I’m evacuating"
            : state.circleStatus === "help"
              ? "I need help"
              : "Not updated yet";
      content = (
        <Screen>
          {header(
            "Family Circle",
            <button
              className="icon-button"
              aria-label="Manage Circle"
              onClick={() => go("manage-circle")}
            >
              <Icon name="settings" />
            </button>,
          )}
          <div className="content">
            <div className={`my-status ${state.circleStatus ?? "none"}`}>
              <span className="avatar">NA</span>
              <div>
                <small>Your status</small>
                <strong>{myStatus}</strong>
                <span>
                  {state.circleStatus
                    ? `Today · 7:48 PM MYT${state.circleNote ? ` · “${state.circleNote}”` : ""}`
                    : "Let your Circle know you are safe"}
                </span>
              </div>
            </div>
            <div className="button-row">
              <ButtonLink to="update-status">Update my status</ButtonLink>
              <button
                className="button button-secondary"
                disabled={quiet}
                onClick={() => notify("Latest alert shared with your Circle (simulated).")}
              >
                <Icon name="bell" />
                Share alert
              </button>
            </div>
            <SectionTitle title="Your Circle" />
            <ul className="member-list">
              {members.map((member) => {
                const reminded = state.reminded.includes(member.name);
                return (
                  <li className="member" key={member.name}>
                    <span className={`avatar ${member.color}`}>{member.initials}</span>
                    <div>
                      <strong>{member.name}</strong>
                      <small>
                        <span
                          className={`dot ${member.recent ? "green" : "amber"}`}
                          aria-hidden="true"
                        />
                        {member.status}
                      </small>
                    </div>
                    <button
                      className="small-button"
                      disabled={reminded}
                      onClick={() => {
                        patch({ reminded: [...state.reminded, member.name] });
                        notify(`Reminder sent to ${member.name.split(" ")[0]} (simulated).`);
                      }}
                    >
                      {reminded ? (
                        <>
                          <Icon name="check" size={14} />
                          Sent
                        </>
                      ) : (
                        "Send reminder"
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="privacy-note">
              <Icon name="lock" />
              <p>
                Exact locations stay private by default. Members see shared statuses, notes, and
                alerts.
              </p>
            </div>
          </div>
        </Screen>
      );
      break;
    }

    case "update-status":
      content = (
        <Screen>
          {header("Update my status")}
          <div className="content form-content">
            <fieldset>
              <legend>How are you?</legend>
              {(
                [
                  ["okay", "check", "I’m okay", "Let your Circle know you are safe."],
                  ["evacuating", "route", "I’m evacuating", "Share that you are moving to safety."],
                  [
                    "help",
                    "help",
                    "I need help",
                    "Tells your Circle. It does not send a help request.",
                  ],
                ] as const
              ).map(([value, icon, title, meta]) => (
                <label
                  className={`status-choice ${statusChoice === value ? "selected" : ""}`}
                  key={value}
                >
                  <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={statusChoice === value}
                    onChange={() => setStatusChoice(value)}
                  />
                  <span className="choice-icon">
                    <Icon name={icon} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{meta}</small>
                  </span>
                  <span className="choice-check">
                    <Icon name="check" />
                  </span>
                </label>
              ))}
            </fieldset>
            {statusChoice === "help" && (
              <div className="inline-note advisory">
                <Icon name="help" />
                <span>
                  Need practical support?{" "}
                  <NavLink to="new-request">Send a private help request</NavLink>
                </span>
              </div>
            )}
            <label className="field">
              <span>
                Note <small>Optional</small>
              </span>
              <textarea
                name="note"
                rows={3}
                placeholder="For example: at Community Hall"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                maxLength={80}
              />
            </label>
            <div className="privacy-note">
              <Icon name="users" />
              <p>{state.removed ? "Amir" : "Amir and Siti"} can see this status and note.</p>
            </div>
            <div className="sticky-action">
              <button
                className="button button-primary"
                onClick={() => {
                  patch({ circleStatus: statusChoice, circleNote: statusNote.trim() });
                  notify("Status shared with your Circle.");
                  go("circle");
                }}
              >
                Share status with Circle
              </button>
            </div>
          </div>
        </Screen>
      );
      break;

    case "manage-circle":
      content = (
        <Screen>
          {header("Manage Circle")}
          <div className="content">
            <SectionTitle title="Members" />
            <div className="list-card">
              <ListRow icon="users" title="Nur Aisyah" meta="You · Circle owner" />
              <ListRow icon="users" title="Amir Rahman" meta="Family member · Active" />
              {!state.removed && (
                <div className="list-row">
                  <span className="row-icon">
                    <Icon name="users" />
                  </span>
                  <span className="row-copy">
                    <strong>Siti Mariam</strong>
                    <small>Family member · Active</small>
                  </span>
                  <button className="text-danger" onClick={() => setRemoveConfirm(true)}>
                    Remove
                  </button>
                </div>
              )}
              <ListRow icon="clock" title="Faris Ahmad" meta="Invitation pending" />
              {state.invited && (
                <ListRow icon="clock" title="Lina Tan" meta="Invitation pending · Just now" />
              )}
            </div>
            {removeConfirm && (
              <div
                className="confirm-panel"
                role="alertdialog"
                aria-labelledby="remove-title"
                aria-describedby="remove-body"
              >
                <strong id="remove-title">Remove Siti from your Circle?</strong>
                <p id="remove-body">She will stop seeing your status and shared alerts.</p>
                <div className="button-row">
                  <button
                    className="button button-danger"
                    onClick={() => {
                      patch({ removed: true });
                      setRemoveConfirm(false);
                      notify("Siti was removed from your Circle.");
                    }}
                  >
                    Remove Siti
                  </button>
                  <button
                    className="button button-secondary"
                    onClick={() => setRemoveConfirm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <button
              className="button button-secondary"
              disabled={state.invited}
              onClick={() => {
                patch({ invited: true });
                notify("Invitation sent to Lina Tan (fictional).");
              }}
            >
              <Icon name="plus" />
              {state.invited ? "Invitation sent" : "Invite a fictional member"}
            </button>
            <div className="notice">
              <Icon name="shield" />
              <div>
                <strong>What members can see</strong>
                <p>
                  Your check-in status, optional note, and alerts you share. Exact locations stay
                  private.
                </p>
              </div>
            </div>
          </div>
        </Screen>
      );
      break;

    case "help":
      content = (
        <Screen>
          {header("HelpLink", <Simulation />)}
          <div className="content">
            <div className="help-hero">
              <span>
                <Icon name="help" size={28} />
              </span>
              <div>
                <h2>Ask for private support</h2>
                <p>In the proposed system, request details go only to authorised responders.</p>
              </div>
            </div>
            <div className="button-row">
              <ButtonLink to="new-request">Request help</ButtonLink>
              <ButtonLink to="request-tracker" variant="secondary">
                My requests
              </ButtonLink>
            </div>
            <SectionTitle title="What can you ask for?" />
            <div className="category-grid">
              {requestTypes.map((type) => (
                <NavLink
                  to="new-request"
                  className="category"
                  key={type.label}
                  onNavigate={() => patch({ requestType: type.label })}
                >
                  <Icon name={type.icon} />
                  <span>{type.label}</span>
                </NavLink>
              ))}
            </div>
            <div className="emergency-callout">
              <Icon name="phone" />
              <div>
                <strong>Need emergency information?</strong>
                <p>Sample contacts and shelters are open to everyone.</p>
              </div>
              <ButtonLink to="emergency" variant="secondary">
                Emergency & shelters
              </ButtonLink>
            </div>
          </div>
        </Screen>
      );
      break;

    case "new-request":
      content = (
        <Screen>
          {header(
            "New private request",
            <StatusBadge tone="neutral" icon="lock">
              Private
            </StatusBadge>,
          )}
          <form
            className="content form-content"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!people || Number(people) < 1) {
                setPeopleError(true);
                document.getElementById("people")?.focus();
                return;
              }
              setPeopleError(false);
              if (state.offline) {
                notify("Saved as a draft on this phone.");
                return;
              }
              patch({ requestSent: true });
              go("request-tracker");
            }}
          >
            <label className="field">
              <span>Type of help</span>
              <select
                name="type"
                value={state.requestType}
                onChange={(e) => patch({ requestType: e.target.value })}
              >
                {requestTypes.map((type) => (
                  <option key={type.label}>{type.label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Affected area</span>
              <input
                name="area"
                defaultValue="Jalan Batu Belah, near the community hall"
                autoComplete="off"
              />
            </label>
            <div className="field">
              <label htmlFor="people">Number of people</label>
              <input
                id="people"
                name="people"
                type="number"
                inputMode="numeric"
                min={1}
                value={people}
                onChange={(e) => setPeople(e.target.value)}
                aria-invalid={peopleError}
                aria-describedby={peopleError ? "people-error" : undefined}
              />
              {peopleError && (
                <p className="field-error" id="people-error">
                  Enter at least 1 person.
                </p>
              )}
            </div>
            <label className="field">
              <span>
                Note <small>Optional</small>
              </span>
              <textarea
                name="note"
                rows={3}
                defaultValue="One older adult needs help reaching a shelter."
              />
            </label>
            <label className="field">
              <span>How should responders reach you?</span>
              <select name="contact" defaultValue="In-app update">
                <option>In-app update</option>
                <option>Sample phone call</option>
              </select>
            </label>
            <div className="share-preview">
              <strong>Shared only with authorised responders</strong>
              <p>
                {state.requestType}, affected area, {people || "0"}{" "}
                {people === "1" ? "person" : "people"}, your note, and contact preference. Not shown
                to your Circle or the public.
              </p>
            </div>
            {state.offline && (
              <div className="offline-banner">
                <Icon name="offline" />
                <div>
                  <strong>You’re offline</strong>
                  <p>Your request will be saved as a draft and sent when you reconnect.</p>
                </div>
              </div>
            )}
            <div className="sticky-action">
              <button className="button button-primary" type="submit">
                {state.offline ? "Save draft on this phone" : "Send private request"}
              </button>
            </div>
          </form>
        </Screen>
      );
      break;

    case "request-tracker":
      content = (
        <Screen>
          {header(
            "Request tracker",
            <StatusBadge tone="neutral" icon="lock">
              Private
            </StatusBadge>,
          )}
          <div className="content">
            {state.requestSent ? (
              <>
                <div className="reference-card">
                  <small>Demo reference</small>
                  <strong>HL-2407-018</strong>
                  <span>{state.requestType} · Sent 7:58 PM MYT</span>
                </div>
                <ProgressSteps active={2} />
                <div className="update-card">
                  <span className="update-icon">
                    <Icon name="users" />
                  </span>
                  <div>
                    <small>Latest update · 8:04 PM MYT</small>
                    <strong>A sample responder was assigned</strong>
                    <p>
                      They will review your request details. Changed from “Under review” 6 minutes
                      ago.
                    </p>
                  </div>
                </div>
                <SectionTitle title="Request details" />
                <dl className="details-list">
                  <div>
                    <dt>Type of help</dt>
                    <dd>{state.requestType}</dd>
                  </div>
                  <div>
                    <dt>Area</dt>
                    <dd>Jalan Batu Belah</dd>
                  </div>
                  <div>
                    <dt>People</dt>
                    <dd>{people}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <div className="empty-inline">
                <Icon name="help" />
                <div>
                  <strong>No requests yet</strong>
                  <p>Private requests you send will appear here with their progress.</p>
                  <NavLink to="new-request">Request help</NavLink>
                </div>
              </div>
            )}
          </div>
        </Screen>
      );
      break;

    case "more":
      content = (
        <Screen>
          {header("More")}
          <div className="content grouped-links">
            <NavLink to="emergency" className="emergency-link">
              <Icon name="shelter" />
              <span>
                <strong>Emergency & shelters</strong>
                <small>Contacts and sample shelters · Works offline</small>
              </span>
              <Icon name="chevron" size={18} />
            </NavLink>
            <SectionTitle title="Prepare" />
            <div className="list-card">
              <ListRow
                icon="shield"
                title="FloodReady"
                meta="Guides, checklists, and quiz"
                to="flood-ready"
              />
              <ListRow
                icon="history"
                title="Flood Memory"
                meta="Past incidents and lessons"
                to="flood-memory"
              />
              <ListRow
                icon="route"
                title="Journey review"
                meta="Check a usual route"
                to="journey-review"
              />
            </div>
            <SectionTitle title="Community" />
            <div className="list-card">
              <ListRow
                icon="report"
                title="Community Pulse"
                meta="Nearby flood reports"
                to="community-pulse"
              />
              <ListRow
                icon="users"
                title="Community Action"
                meta="HealLoop follow-ups and clean-ups"
                to="community-action"
              />
            </div>
            <SectionTitle title="Settings" />
            <div className="list-card">
              <ListRow
                icon="offline"
                title="Offline"
                meta="Saved information and report queue"
                to="offline"
              />
              <ListRow
                icon="settings"
                title="Settings & about"
                meta="Areas, alerts, privacy, and demo controls"
                to="settings"
              />
            </div>
          </div>
        </Screen>
      );
      break;

    case "community-pulse":
      content = (
        <Screen>
          {header("Community Pulse", <Simulation />)}
          <div className="content">
            <ButtonLink to="new-report" icon="plus">
              Report flooding
            </ButtonLink>
            <SectionTitle title="Jalan Batu Belah incident" action={<small>Batu Belah</small>} />
            <NavLink to="report-detail" className="report-card">
              <div className="report-thumb">
                <MapArt incident={state.incident} variant="thumb" />
              </div>
              <div>
                <StatusBadge tone="advisory" icon="report">
                  Under review
                </StatusBadge>
                <h3>Flooded road · Water across one lane</h3>
                <p>Approximate location · Photo attached · 7:30 PM MYT</p>
              </div>
            </NavLink>
            <SectionTitle title="Earlier nearby" />
            <div className="list-card">
              <ListRow
                icon="water"
                title="Blocked drain near Jalan Sentosa"
                meta="6:48 PM MYT · Cleared by field team"
                to="report-detail"
                badge={
                  <StatusBadge tone="resolved" icon="check">
                    Resolved
                  </StatusBadge>
                }
              />
            </div>
          </div>
        </Screen>
      );
      break;

    case "new-report":
      content = (
        <Screen>
          {header("Report flooding", <Simulation />)}
          <form
            className="content form-content"
            onSubmit={(event) => {
              event.preventDefault();
              patch({ reportSubmitted: true, queueStatus: "pending" });
              if (state.offline) {
                notify("Saved on this phone. It will send when you reconnect.");
                go("offline");
              } else {
                notify("Report submitted for review.");
                go("report-detail");
              }
            }}
          >
            <fieldset>
              <legend>What did you see?</legend>
              <div className="choice-grid">
                {(
                  [
                    ["Flooded road", "road"],
                    ["Rising water", "water"],
                    ["Blocked drain", "alert"],
                    ["Other", "more"],
                  ] as const
                ).map(([label, icon]) => (
                  <label
                    className={`small-choice ${reportCategory === label ? "selected" : ""}`}
                    key={label}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={label}
                      checked={reportCategory === label}
                      onChange={() => setReportCategory(label)}
                    />
                    <Icon name={icon} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="field">
              <span className="field-label">Approximate location</span>
              <div className="pin-preview">
                <MapArt incident="quiet" variant="compact" />
                <span className="pin-drop" aria-hidden="true">
                  <Icon name="pin" size={28} stroke={2.2} />
                </span>
              </div>
              <small className="field-hint">
                Sample pin near the community hall. Shown as an approximate area.
              </small>
            </div>
            <label className="upload-box">
              <input type="file" accept="image/*" />
              <Icon name="plus" />
              <strong>Add a photo</strong>
              <small>Optional</small>
            </label>
            <label className="field">
              <span>Short description</span>
              <textarea
                name="description"
                rows={3}
                defaultValue="Water is covering one lane near the community hall."
              />
            </label>
            <div className="share-preview">
              <strong>Visible to the community</strong>
              <p>
                {reportCategory}, approximate location, optional photo, description, and time. Your
                name and home location stay private.
              </p>
            </div>
            <div className="sticky-action">
              <button className="button button-primary" type="submit">
                {state.offline ? "Save on this phone" : "Submit report for review"}
              </button>
            </div>
          </form>
        </Screen>
      );
      break;

    case "report-detail":
      content = (
        <Screen>
          {header("Community report", <Simulation />)}
          <div className="content">
            <div className="report-detail-map">
              <MapArt incident={inc} variant="compact" />
            </div>
            <StatusBadge tone="advisory" icon="report">
              {state.reportSubmitted ? "Report submitted for review" : "Under review"}
            </StatusBadge>
            <SectionTitle title="Original observation" />
            <div className="observation">
              <h3>Flooded road</h3>
              <p>“Water is covering one lane near the community hall.”</p>
              <dl className="details-list">
                <div>
                  <dt>Observed</dt>
                  <dd className="mono">7:30 PM MYT</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>Approximate area only</dd>
                </div>
                <div>
                  <dt>Reporter</dt>
                  <dd>Not shown publicly</dd>
                </div>
              </dl>
            </div>
            <SectionTitle title="Later updates" />
            <Timeline incident={inc} include={["sensor", "ai", "field"]} />
          </div>
        </Screen>
      );
      break;

    case "emergency":
      content = (
        <Screen tabs={state.signedIn}>
          {header("Emergency & shelters")}
          <div className="content">
            <div className="emergency-number">
              <Icon name="phone" size={26} />
              <div>
                <small>Emergency services (sample)</small>
                <strong>999</strong>
              </div>
              <button
                className="button button-light"
                onClick={() => notify("Call preview only. This demo does not place calls.")}
              >
                Preview call
              </button>
            </div>
            <div className="list-card">
              <ListRow
                icon="phone"
                title="Klang district operations room"
                meta="Sample contact · Saved 7:10 PM MYT"
              />
            </div>
            <SectionTitle title="Sample shelters" action={<small>Updated 7:10 PM MYT</small>} />
            <div className="list-card">
              <ListRow
                icon="shelter"
                title="Batu Belah Community Hall"
                meta="1.2 km · Opening confirmed"
                to="shelter-detail"
                badge={
                  <StatusBadge tone="resolved" icon="check">
                    Open
                  </StatusBadge>
                }
              />
              <ListRow
                icon="shelter"
                title="Dewan Meru"
                meta="3.8 km · Opening not confirmed"
                to="shelter-detail"
                badge={
                  <StatusBadge tone="neutral" icon="clock">
                    Unknown
                  </StatusBadge>
                }
              />
            </div>
            <button
              className="button button-secondary"
              disabled={state.shelterSaved}
              onClick={() => {
                patch({ shelterSaved: true });
                notify("Contacts and shelters saved for offline use.");
              }}
            >
              <Icon name={state.shelterSaved ? "check" : "offline"} />
              {state.shelterSaved ? "Saved for offline · 7:50 PM MYT" : "Save for offline"}
            </button>
          </div>
        </Screen>
      );
      break;

    case "shelter-detail":
      content = (
        <Screen tabs={state.signedIn}>
          {header("Shelter detail", <Simulation />)}
          <div className="shelter-map">
            <MapArt incident={inc} variant="compact" showAlt />
          </div>
          <div className="content sheet-overlap">
            <StatusBadge tone="resolved" icon="check">
              Opening confirmed · 7:10 PM MYT
            </StatusBadge>
            <h2 className="screen-title">Batu Belah Community Hall</h2>
            <p className="lede">Sample facility · 12 Lorong Dewan, Batu Belah</p>
            <div className="metric-grid">
              <div>
                <Icon name="route" />
                <strong>1.2 km</strong>
                <small>Illustrative distance</small>
              </div>
              <div>
                <Icon name="clock" />
                <strong className="mono">7:10 PM</strong>
                <small>Last update (MYT)</small>
              </div>
            </div>
            <SectionTitle title="Accessibility" />
            <ul className="feature-list">
              <li>
                <Icon name="check" />
                Step-free entrance
              </li>
              <li>
                <Icon name="check" />
                Accessible toilet
              </li>
              <li>
                <Icon name="check" />
                Quiet family area
              </li>
            </ul>
            <div className="button-stack">
              <button
                className="button button-primary"
                onClick={() =>
                  notify("Directions preview: about 1.2 km via Jalan Sungai. Demo only.")
                }
              >
                <Icon name="route" />
                Preview directions
              </button>
              <button
                className="button button-secondary"
                disabled={state.shelterSaved}
                onClick={() => {
                  patch({ shelterSaved: true });
                  notify("Shelter saved for offline use.");
                }}
              >
                <Icon name={state.shelterSaved ? "check" : "offline"} />
                {state.shelterSaved ? "Saved for offline" : "Save for offline"}
              </button>
            </div>
          </div>
        </Screen>
      );
      break;

    case "flood-ready":
      content = (
        <Screen>
          {header("FloodReady")}
          <div className="content">
            {!quiet && (
              <NavLink to="alert-detail" className="inline-note urgent-link">
                <Icon name={statusIcon} />
                <span>
                  Active alert: Jalan Batu Belah {closed ? "is closed" : "is under review"}. View
                  alert
                </span>
              </NavLink>
            )}
            <div className="ready-hero">
              <span>
                <Icon name="shield" size={28} />
              </span>
              <div>
                <small>Quick tip</small>
                <h2>Keep shoes and a torch near your exit.</h2>
              </div>
            </div>
            <div className="progress-card">
              <div>
                <strong>
                  {checksDone} of {allChecks.length} steps done
                </strong>
                <span>{Math.round((checksDone / allChecks.length) * 100)}%</span>
              </div>
              <div
                className="progress-bar"
                role="progressbar"
                aria-valuenow={checksDone}
                aria-valuemin={0}
                aria-valuemax={allChecks.length}
                aria-label="FloodReady progress"
              >
                <i style={{ width: `${(checksDone / allChecks.length) * 100}%` }} />
              </div>
            </div>
            <SectionTitle title="Prepare by stage" />
            <div className="stage-list">
              {(Object.keys(guides) as Stage[]).map((stage) => (
                <ListRow
                  key={stage}
                  icon={guides[stage].icon}
                  title={guides[stage].label}
                  meta={`Guide and checklist · ${state.checks[stage].filter(Boolean).length} of 4 done`}
                  to="guide"
                  onNavigate={() => setGuideStage(stage)}
                />
              ))}
            </div>
            <div className="quiz-callout">
              <div>
                <strong>Flood quiz</strong>
                <p>Optional · 3 questions</p>
              </div>
              <ButtonLink
                to="quiz"
                variant="secondary"
                onNavigate={() => {
                  setQuizIndex(0);
                  setQuizAnswer(null);
                }}
              >
                {state.quizComplete ? "Retake quiz" : "Take the quiz"}
              </ButtonLink>
            </div>
          </div>
        </Screen>
      );
      break;

    case "guide": {
      const guide = guides[guideStage];
      const done = state.checks[guideStage].filter(Boolean).length;
      content = (
        <Screen>
          {header("FloodReady guide")}
          <div className="content">
            <div className="stage-switch" role="group" aria-label="Stage">
              {(Object.keys(guides) as Stage[]).map((stage) => (
                <button
                  key={stage}
                  aria-pressed={guideStage === stage}
                  onClick={() => setGuideStage(stage)}
                >
                  {guides[stage].short}
                </button>
              ))}
            </div>
            <h2 className="screen-title">{guide.label}</h2>
            <div className="guide-card">
              <Icon name={guide.icon} />
              <div>
                <strong>{guide.tipTitle}</strong>
                <p>{guide.tip}</p>
              </div>
            </div>
            <SectionTitle
              title="Checklist"
              action={<small>{done} of 4 done · Saved on this phone</small>}
            />
            <div className="checklist">
              {guide.items.map((label, index) => (
                <label key={label}>
                  <input
                    type="checkbox"
                    checked={state.checks[guideStage][index]}
                    onChange={() => dispatch({ type: "toggle-check", stage: guideStage, index })}
                  />
                  <span>
                    <span className="check-box">
                      <Icon name="check" size={16} stroke={2.6} />
                    </span>
                    {label}
                  </span>
                </label>
              ))}
            </div>
            <ButtonLink
              to="quiz"
              variant="secondary"
              onNavigate={() => {
                setQuizIndex(0);
                setQuizAnswer(null);
              }}
            >
              Take the optional quiz
            </ButtonLink>
          </div>
        </Screen>
      );
      break;
    }

    case "quiz": {
      const question = quiz[quizIndex];
      const correct = quizAnswer === question.correct;
      content = (
        <Screen>
          {header(
            "Flood quiz",
            <span className="quiz-progress">
              {Math.min(quizIndex + 1, quiz.length)} of {quiz.length}
            </span>,
          )}
          <div className="content quiz-screen">
            <div
              className="progress-bar"
              role="progressbar"
              aria-label="Quiz progress"
              aria-valuenow={quizIndex}
              aria-valuemin={0}
              aria-valuemax={quiz.length}
            >
              <i style={{ width: `${((quizIndex + (correct ? 1 : 0)) / quiz.length) * 100}%` }} />
            </div>
            {quizIndex >= quiz.length ? null : (
              <>
                <span className="question-icon">
                  <Icon name={question.icon} size={30} />
                </span>
                <h2>{question.question}</h2>
                <div className="answer-list" role="group" aria-label="Answers">
                  {question.answers.map((answer, index) => (
                    <button
                      key={answer}
                      aria-pressed={quizAnswer === index}
                      className={
                        quizAnswer === index ? (index === question.correct ? "right" : "wrong") : ""
                      }
                      onClick={() => setQuizAnswer(index)}
                    >
                      <span>{answer}</span>
                      {quizAnswer === index && (
                        <Icon name={index === question.correct ? "check" : "close"} />
                      )}
                    </button>
                  ))}
                </div>
                <div aria-live="polite">
                  {quizAnswer !== null && (
                    <div className={`answer-feedback ${correct ? "correct" : "wrong"}`}>
                      <strong>{correct ? "Correct" : "Not quite. Try another answer."}</strong>
                      <p>{question.explanation}</p>
                    </div>
                  )}
                </div>
                {correct && (
                  <button
                    className="button button-primary"
                    onClick={() => {
                      if (quizIndex === quiz.length - 1) {
                        patch({ quizComplete: true });
                        notify("Quiz complete. Nice work.");
                        go("flood-ready");
                      } else {
                        setQuizIndex(quizIndex + 1);
                        setQuizAnswer(null);
                      }
                    }}
                  >
                    {quizIndex === quiz.length - 1 ? "Finish quiz" : "Next question"}
                  </button>
                )}
                <button className="text-button" onClick={back}>
                  Exit quiz
                </button>
              </>
            )}
          </div>
        </Screen>
      );
      break;
    }

    case "flood-memory":
      content = (
        <Screen>
          {header(
            "Flood Memory",
            <StatusBadge tone="neutral" icon="history">
              Historical
            </StatusBadge>,
          )}
          <div className="content">
            <div className="history-summary">
              <Icon name="history" size={26} />
              <div>
                <small>Recurring risk</small>
                <h2>Drainage near Jalan Batu Belah</h2>
                <p>Water collected at the same drain in two recorded demo incidents.</p>
              </div>
            </div>
            <SectionTitle title="Past incidents · Batu Belah" />
            {state.incident === "closed" && (
              <ListRow
                icon="barrier"
                title="Jalan Batu Belah closure · Tonight"
                meta="Recorded 7:42 PM MYT · Added to Flood Memory"
                badge={
                  <StatusBadge tone="urgent" icon="barrier">
                    Recorded
                  </StatusBadge>
                }
              />
            )}
            <NavLink to="past-incident" className="past-card">
              <div className="past-map">
                <MapArt incident="closed" variant="thumb" />
              </div>
              <div>
                <StatusBadge tone="neutral" icon="history">
                  Historical record
                </StatusBadge>
                <h3>Jalan Batu Belah closure</h3>
                <p>14 Nov 2024 · Peak 0.92 m · Closed 36 min · Drain cleared afterwards</p>
                <span className="inline-link">
                  Open timeline <Icon name="arrow" size={16} />
                </span>
              </div>
            </NavLink>
            <ButtonLink to="flood-ready" icon="shield">
              Prepare for the next flood
            </ButtonLink>
          </div>
        </Screen>
      );
      break;

    case "past-incident":
      content = (
        <Screen>
          {header(
            "Past incident",
            <StatusBadge tone="neutral" icon="history">
              Historical
            </StatusBadge>,
          )}
          <div className="archived-map">
            <MapArt incident="closed" variant="compact" />
          </div>
          <div className="content sheet-overlap">
            <h2 className="screen-title">Jalan Batu Belah closure</h2>
            <p className="lede">Historical demo record · 14 Nov 2024</p>
            <div className="peak-card">
              <Icon name="water" />
              <div>
                <small>Recorded peak</small>
                <strong>
                  0.92 <span>m</span>
                </strong>
              </div>
              <time>8:06 PM MYT</time>
            </div>
            <SectionTitle title="Closure timeline" />
            <ol className="timeline">
              {[
                ["7:51 PM MYT", "First community report"],
                ["8:06 PM MYT", "Peak reading at S-04"],
                ["8:12 PM MYT", "Field team closed the road"],
                ["8:48 PM MYT", "Road reopened after inspection"],
              ].map(([time, title]) => (
                <li className="timeline-item" key={time}>
                  <span className="timeline-dot">
                    <Icon name="clock" size={16} />
                  </span>
                  <div>
                    <time>{time}</time>
                    <strong>{title}</strong>
                  </div>
                </li>
              ))}
            </ol>
            <div className="action-result">
              <strong>Action taken</strong>
              <p>
                The drain was cleared and the road reopened. The drain kept flooding, so it was
                added to HealLoop for follow-up.
              </p>
              <ButtonLink to="community-action" variant="secondary">
                View drainage follow-up
              </ButtonLink>
            </div>
          </div>
        </Screen>
      );
      break;

    case "community-action":
      content = (
        <Screen>
          {header("Community Action", <Simulation />)}
          <div className="content">
            <div className="loop-hero">
              <small>HealLoop follow-up</small>
              <h2>Recurring drainage issue</h2>
              <p>Jalan Batu Belah · Public summary</p>
            </div>
            <ol className="heal-steps">
              {["Reported", "Inspection planned", "Action taken", "Follow-up"].map(
                (label, index) => (
                  <li
                    className={index < 2 ? "done" : index === 2 ? "current" : ""}
                    key={label}
                    aria-current={index === 2 ? "step" : undefined}
                  >
                    <span>{index < 2 ? <Icon name="check" size={14} /> : index + 1}</span>
                    <div>
                      <strong>{label}</strong>
                      <small>
                        {index === 0
                          ? "14 Nov 2024"
                          : index === 1
                            ? "Inspection on 22 Jul"
                            : index === 2
                              ? "Waiting for inspection results"
                              : "After the next heavy rain"}
                      </small>
                    </div>
                  </li>
                ),
              )}
            </ol>
            <SectionTitle title="Local clean-ups" />
            <NavLink to="activity-detail" className="activity-card">
              <div className="activity-date">
                <strong>26</strong>
                <span>Jul</span>
              </div>
              <div>
                <h3>Community drain clean-up</h3>
                <p>Sat · 8:00 AM · Batu Belah Community Hall</p>
                <StatusBadge tone="resolved" icon="users">
                  {state.joined ? "You joined" : "6 places left"}
                </StatusBadge>
              </div>
            </NavLink>
            <ButtonLink
              to="organise-activity"
              variant="secondary"
              icon="plus"
              onNavigate={() => setActivityStep("edit")}
            >
              Organise an activity
            </ButtonLink>
          </div>
        </Screen>
      );
      break;

    case "activity-detail":
      content = (
        <Screen>
          {header("Activity detail", <Simulation />)}
          <div className="activity-cover" aria-hidden="true">
            <Icon name="broom" size={44} />
          </div>
          <div className="content sheet-overlap">
            <StatusBadge tone="resolved" icon="users">
              {state.joined ? "You joined · 5 places left" : "6 places left"}
            </StatusBadge>
            <h2 className="screen-title">Community drain clean-up</h2>
            <p className="lede">
              Help clear litter from the drain that keeps flooding Jalan Batu Belah.
            </p>
            <dl className="activity-details">
              <div>
                <Icon name="clock" />
                <dt>Time</dt>
                <dd>Sat, 26 Jul · 8:00 AM MYT</dd>
              </div>
              <div>
                <Icon name="pin" />
                <dt>Meeting point</dt>
                <dd>Batu Belah Community Hall</dd>
              </div>
              <div>
                <Icon name="users" />
                <dt>Organiser</dt>
                <dd>Batu Belah Volunteers (sample)</dd>
              </div>
            </dl>
            {state.joined ? (
              <div className="button-stack">
                <div className="joined-message" role="status">
                  <Icon name="check" />
                  <div>
                    <strong>You joined this clean-up</strong>
                    <p>Saved on this demo phone.</p>
                  </div>
                </div>
                {removeConfirm ? (
                  <div className="confirm-panel" role="alertdialog" aria-labelledby="leave-title">
                    <strong id="leave-title">Leave this clean-up?</strong>
                    <div className="button-row">
                      <button
                        className="button button-danger"
                        onClick={() => {
                          patch({ joined: false });
                          setRemoveConfirm(false);
                        }}
                      >
                        Leave activity
                      </button>
                      <button
                        className="button button-secondary"
                        onClick={() => setRemoveConfirm(false)}
                      >
                        Stay
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="button button-secondary"
                    onClick={() => setRemoveConfirm(true)}
                  >
                    Leave activity
                  </button>
                )}
              </div>
            ) : (
              <button
                className="button button-primary"
                onClick={() => {
                  patch({ joined: true });
                  notify("You joined the clean-up.");
                }}
              >
                Join activity
              </button>
            )}
          </div>
        </Screen>
      );
      break;

    case "organise-activity":
      content = (
        <Screen>
          {header("Organise an activity")}
          {activityStep === "edit" && (
            <form
              className="content form-content"
              onSubmit={(event) => {
                event.preventDefault();
                setActivityStep("preview");
              }}
            >
              <label className="field">
                <span>Title</span>
                <input name="title" defaultValue="Neighbourhood drain check" />
              </label>
              <label className="field">
                <span>Meeting point</span>
                <input name="location" defaultValue="Batu Belah Community Hall" />
              </label>
              <div className="split-fields">
                <label className="field">
                  <span>Date</span>
                  <input name="date" type="date" defaultValue="2025-08-02" />
                </label>
                <label className="field">
                  <span>Max people</span>
                  <input name="limit" type="number" inputMode="numeric" min={1} defaultValue={12} />
                </label>
              </div>
              <label className="field">
                <span>Notes</span>
                <textarea
                  name="notes"
                  rows={4}
                  defaultValue="Walk the neighbourhood and note drains that need follow-up."
                />
              </label>
              <div className="sticky-action">
                <button className="button button-primary" type="submit">
                  Preview activity
                </button>
              </div>
            </form>
          )}
          {activityStep === "preview" && (
            <div className="content">
              <small className="eyebrow-dark">Preview</small>
              <div className="activity-card static">
                <div className="activity-date">
                  <strong>2</strong>
                  <span>Aug</span>
                </div>
                <div>
                  <h3>Neighbourhood drain check</h3>
                  <p>Sat · Batu Belah Community Hall · Up to 12 people</p>
                </div>
              </div>
              <p className="lede">Walk the neighbourhood and note drains that need follow-up.</p>
              <div className="button-stack">
                <button
                  className="button button-primary"
                  onClick={() => setActivityStep("submitted")}
                >
                  Submit for review
                </button>
                <button className="button button-secondary" onClick={() => setActivityStep("edit")}>
                  Edit details
                </button>
              </div>
            </div>
          )}
          {activityStep === "submitted" && (
            <div className="content completion">
              <span>
                <Icon name="check" size={32} />
              </span>
              <h2>Submitted for review</h2>
              <p>
                A community moderator would check this sample activity before it appears publicly.
              </p>
              <ButtonLink to="community-action">Back to Community Action</ButtonLink>
            </div>
          )}
        </Screen>
      );
      break;

    case "offline":
      content = (
        <Screen>
          {header(
            "Offline",
            <StatusBadge tone="neutral" icon="offline">
              {state.offline ? "Offline" : "Online"}
            </StatusBadge>,
          )}
          <div className="content">
            <div className="offline-hero">
              <Icon name="offline" size={28} />
              <div>
                <h2>{state.offline ? "You’re offline" : "You’re back online"}</h2>
                <p className="mono">Last sync · 7:42 PM MYT</p>
              </div>
            </div>
            <div className="warning-note">
              <Icon name="alert" />
              <p>Road conditions may have changed since the last update.</p>
            </div>
            <SectionTitle title="Saved on this phone" />
            <div className="list-card">
              <ListRow
                icon="phone"
                title="Emergency contacts"
                meta="2 sample contacts"
                to="emergency"
              />
              <ListRow
                icon="shelter"
                title="Batu Belah Community Hall"
                meta={state.shelterSaved ? "Saved · 7:50 PM MYT" : "Not saved yet · Open to save"}
                to="shelter-detail"
              />
              <ListRow
                icon="book"
                title="FloodReady guides"
                meta="Before, during, and after flooding"
                to="guide"
              />
            </div>
            <SectionTitle title="Report queue" />
            <div className="queue-card">
              <span className={`queue-icon ${state.queueStatus}`}>
                <Icon name={state.queueStatus === "sent" ? "check" : "report"} />
              </span>
              <div>
                <strong>Flooded road report</strong>
                <small>
                  {state.queueStatus === "sent"
                    ? "Sent 7:52 PM MYT · Now under review"
                    : "Saved on this phone · 7:46 PM MYT"}
                </small>
              </div>
              <StatusBadge
                tone={state.queueStatus === "sent" ? "resolved" : "advisory"}
                icon={state.queueStatus === "sent" ? "check" : "clock"}
              >
                {state.queueStatus === "sent"
                  ? "Sent"
                  : state.queueStatus === "sending"
                    ? "Sending"
                    : "Pending"}
              </StatusBadge>
            </div>
            {state.queueStatus !== "sent" && (
              <button
                className="button button-primary"
                disabled={state.queueStatus === "sending"}
                onClick={() => {
                  patch({ offline: false, queueStatus: "sending" });
                  window.setTimeout(
                    () => dispatch({ type: "patch", value: { queueStatus: "sent" } }),
                    1200,
                  );
                }}
              >
                {state.queueStatus === "sending"
                  ? "Sending…"
                  : state.offline
                    ? "Reconnect and sync"
                    : "Sync now"}
              </button>
            )}
            <p className="fine-print">A queued report only shows as sent after it syncs.</p>
          </div>
        </Screen>
      );
      break;

    case "settings":
      content = (
        <Screen>
          {header("Settings & about")}
          <div className="content settings-content">
            <SectionTitle title="Preferences" />
            <div className="settings-card">
              <NavLink
                to="set-area"
                className="setting-row"
                onNavigate={() => {
                  setAreaChoice(state.area);
                  setSetupStep(1);
                }}
              >
                <span>
                  <Icon name="pin" />
                </span>
                <div>
                  <strong>Saved areas</strong>
                  <small>{state.area}</small>
                </div>
                <Icon name="chevron" size={18} />
              </NavLink>
              <label className="toggle-row">
                <span>
                  <strong>Flood notifications</strong>
                  <small>Alerts for saved areas</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={state.notifications}
                  onChange={(e) => patch({ notifications: e.target.checked })}
                />
              </label>
              <button
                className="setting-row"
                onClick={() => {
                  playTone();
                  notify("Playing the standard alert sound.");
                }}
              >
                <span>
                  <Icon name="sound" />
                </span>
                <div>
                  <strong>Alert sound</strong>
                  <small>Standard tone · Play preview</small>
                </div>
              </button>
              <label className="toggle-row">
                <span>
                  <strong>Larger text</strong>
                  <small>Increase text size across the app</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={state.largeText}
                  onChange={(e) => patch({ largeText: e.target.checked })}
                />
              </label>
              <details className="setting-details">
                <summary>
                  <span>
                    <Icon name="lock" />
                  </span>
                  <div>
                    <strong>Privacy</strong>
                    <small>What AlurTwin shares</small>
                  </div>
                  <Icon name="chevronDown" size={18} />
                </summary>
                <p>
                  Community reports hide your name and home. Help requests go only to authorised
                  responders. Circle members never see your exact location.
                </p>
              </details>
              <NavLink to="offline" className="setting-row">
                <span>
                  <Icon name="offline" />
                </span>
                <div>
                  <strong>Offline data</strong>
                  <small>
                    {state.shelterSaved ? "Contacts, 1 shelter, and guides" : "Contacts and guides"}
                  </small>
                </div>
                <Icon name="chevron" size={18} />
              </NavLink>
            </div>
            <SectionTitle title="Demo controls" action={<small>For presentations</small>} />
            <div className="demo-controls" role="group" aria-label="Demo state">
              {(
                [
                  ["quiet", "Quiet day"],
                  ["review", "Under review"],
                  ["closed", "Field-confirmed closure"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={state.incident === value && !state.offline}
                  onClick={() => {
                    patch({ incident: value, offline: false, area: areas[0].name });
                    notify(`Demo state: ${label}.`);
                  }}
                >
                  {label}
                </button>
              ))}
              <button
                aria-pressed={state.offline}
                onClick={() => {
                  patch({ offline: true, queueStatus: "pending" });
                  notify("Demo state: Offline.");
                }}
              >
                Offline
              </button>
            </div>
            <button
              className="text-button"
              onClick={() => {
                dispatch({ type: "reset" });
                notify("Demo reset.");
              }}
            >
              Reset demo
            </button>
            <SectionTitle title="About" />
            <div className="about-card">
              <img src="/assets/alurtwin-logo-full.webp" alt="AlurTwin digital twin" />
              <p>ICT554 academic prototype</p>
              <small>Copyright application reference IP/CR/10814</small>
              <span>Resident app · Fictional data · Version 1.1</span>
            </div>
          </div>
        </Screen>
      );
      break;
  }

  const screenIndex = screens.findIndex((item) => item.id === screen);
  const showTabs =
    !entryScreens.has(screen) &&
    !(["emergency", "shelter-detail"].includes(screen) && !state.signedIn);

  return (
    <div className="prototype-stage">
      <div className="frame-label" aria-hidden="true">
        <span>{String(screenIndex + 1).padStart(2, "0")} / 31</span>
        <strong>{screens[screenIndex]?.name}</strong>
      </div>
      <div className="phone-frame">
        {state.offline && screen !== "offline" && (
          <NavLink to="offline" className="global-offline">
            <Icon name="offline" size={16} />
            You’re offline · View saved information
          </NavLink>
        )}
        <Fragment key={screen}>{content}</Fragment>
        {showTabs && <BottomTabs active={screen} />}
        <div
          className={`toast ${toast ? "show" : ""} ${showTabs ? "" : "no-tabs"}`}
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      </div>
    </div>
  );
}
