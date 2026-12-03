import {
  backupLimit,
  focusStorageKey,
  generationKey,
  goalViewKey,
  readLocal,
  reminderKey,
} from "./local-preferences";
import brand from "./brand.json";
import { workspaceThemes } from "./data";
import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "./styles.css";
import { createRoot } from "react-dom/client";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ChangeEvent, MouseEvent } from "react";
import {
  Aperture,
  CalendarDays,
  CircleHelp,
  Compass,
  House,
  Menu,
  Settings as SettingsIcon,
  Sprout,
  X,
} from "lucide-react";
import { exportFocus, Focus, idleFocusBackup, portableFocus } from "./Focus";
import {
  addSession,
  emptyWorkspace,
  loadWorkspaceState,
  parseBackup,
  updateWorkspace,
} from "./data";
import type { FocusRecord, Workspace } from "./data";

const Retention = lazy(() =>
  import("./Retention").then(({ Retention }) => ({ default: Retention })),
);
const Countdown = lazy(() =>
  import("./Countdown").then(({ Countdown }) => ({ default: Countdown })),
);

const pages = [
  { id: "focus", name: "Focus Studio", icon: Aperture },
  { id: "today", name: "Today", icon: House },
  { id: "investments", name: "Life Investments", icon: Sprout },
  { id: "visualizer", name: "Life Journey", icon: Compass },
  { id: "countdown", name: "Countdown Studio", icon: CalendarDays },
  { id: "settings", name: "Settings", icon: SettingsIcon },
] as const;
type Page = (typeof pages)[number]["id"];
const pageFromLocation = (): Page =>
  pages.find(({ id }) => "/" + id === location.pathname.replace(/\/$/, ""))
    ?.id ?? "focus";
const hrefFor = (page: Page) => `/${page}/`;

function useWorkspace() {
  const [workspace, setWorkspace] = useState(emptyWorkspace);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const writeSequence = useRef(0);
  const generationRef = useRef<string | undefined>(undefined);
  const [generation, setGeneration] = useState("");
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const sequence = writeSequence.current;
      try {
        const stored = await loadWorkspaceState();
        if (active && sequence === writeSequence.current) {
          generationRef.current = stored.generation;
          setGeneration(stored.generation);
          setWorkspace(stored.workspace);
        }
      } catch {
        if (active) setStorageError(true);
      } finally {
        if (active) setReady(true);
      }
    };
    void refresh();
    if (typeof BroadcastChannel !== "undefined") {
      channel.current = new BroadcastChannel("lifecanvas-workspace");
      channel.current.onmessage = () => {
        void refresh();
      };
    }
    const refreshFromStorage = (event: StorageEvent) => {
      if (event.key === generationKey) void refresh();
    };
    const refreshVisible = () => {
      if (!document.hidden) void refresh();
    };
    window.addEventListener("storage", refreshFromStorage);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      active = false;
      window.removeEventListener("storage", refreshFromStorage);
      document.removeEventListener("visibilitychange", refreshVisible);
      channel.current?.close();
      channel.current = null;
    };
  }, []);
  const update = useCallback(
    async (change: (workspace: Workspace) => Workspace, optimistic = true) => {
      const expected = generationRef.current;
      if (expected === undefined || expected !== generation) return false;
      const sequence = ++writeSequence.current;
      if (optimistic) setWorkspace(change);
      try {
        const stored = await updateWorkspace(change, expected);
        if (sequence === writeSequence.current) setWorkspace(stored);
        channel.current?.postMessage("updated");
        return true;
      } catch {
        setStorageError(true);
        return false;
      }
    },
    [generation],
  );
  async function replace(
    next: Workspace,
    focus?: ReturnType<typeof portableFocus>,
    list?: "grid" | "list",
  ) {
    const expected = generationRef.current;
    if (expected === undefined) return "failed";
    const sequence = ++writeSequence.current;
    const revision = crypto.randomUUID();
    try {
      await updateWorkspace(() => next, expected, revision);
    } catch {
      setStorageError(true);
      return "failed";
    }
    let complete = true;
    try {
      for (const key of [focusStorageKey, goalViewKey, reminderKey])
        localStorage.removeItem(key);
      if (focus)
        localStorage.setItem(
          focusStorageKey,
          JSON.stringify(idleFocusBackup(focus, revision)),
        );
      if (list) localStorage.setItem(goalViewKey, list);
      localStorage.setItem(generationKey, revision);
    } catch {
      complete = false;
    }
    generationRef.current = revision;
    writeSequence.current = Math.max(sequence, writeSequence.current) + 1;
    setGeneration(revision);
    setWorkspace(next);
    channel.current?.postMessage("updated");
    return complete ? "saved" : "partial";
  }
  return { workspace, generation, ready, storageError, update, replace };
}

function App() {
  const [page, setPage] = useState(pageFromLocation);
  const [focusNavExpanded, setFocusNavExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [hiddenCompletion, setHiddenCompletion] = useState("");
  const [goalRequest, setGoalRequest] = useState<{
    id?: string;
    key: number;
    minutes?: number;
  }>();
  const goalRequestSequence = useRef(0);
  const { workspace, generation, ready, storageError, update, replace } =
    useWorkspace();
  const main = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    sidebar.current?.querySelector("a")?.focus();
    const desktop = window.matchMedia("(min-width: 761px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [menuOpen]);

  useEffect(() => {
    const pop = () => {
      setPage(pageFromLocation());
      setMenuOpen(false);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = workspace.theme;
  }, [workspace.theme]);
  useEffect(() => {
    document.title = `${pages.find(({ id }) => id === page)?.name} · ${brand.name}`;
  }, [page]);

  const navigate = (next: Page, event?: MouseEvent<HTMLAnchorElement>) => {
    if (
      event &&
      (event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        event.button !== 0)
    )
      return;
    event?.preventDefault();
    if (next === "focus") setHiddenCompletion("");
    if (next !== page) {
      history.pushState(null, "", hrefFor(next));
      setPage(next);
      window.scrollTo(0, 0);
    }
    if (next !== page || menuOpen) {
      requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    }
    setMenuOpen(false);
  };
  const saveSession = useCallback(
    (session: FocusRecord) => {
      return update((current) => addSession(current, session));
    },
    [update],
  );

  function changeSession(id: string, replacement: FocusRecord | null) {
    return update(
      (current) => ({
        ...current,
        sessions: replacement
          ? current.sessions.map((session) =>
              session.id === id ? replacement : session,
            )
          : current.sessions.filter((session) => session.id !== id),
      }),
      false,
    );
  }
  return (
    <div
      className="app-shell"
      data-page={page}
      data-focus-rail={
        page === "focus" && !focusNavExpanded ? "true" : undefined
      }
      data-immersive={page === "focus" && immersive ? "true" : undefined}
    >
      <a className="skip-link" href="#content" inert={menuOpen}>
        Skip to content
      </a>
      <aside
        className="side-panel"
        aria-label="Workspace"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menu.current?.focus();
          }
        }}
      >
        <a
          className="brand"
          aria-label={brand.name}
          inert={menuOpen}
          href={hrefFor("focus")}
          onClick={(e) => navigate("focus", e)}
        >
          <img src={brand.icon} alt="" width="36" height="36" />{" "}
          <span>{brand.name}</span>
        </a>
        {page === "focus" && (
          <button
            type="button"
            className="focus-nav-toggle"
            aria-controls="workspace-nav"
            aria-expanded={focusNavExpanded}
            aria-label={
              focusNavExpanded
                ? "Collapse workspace navigation"
                : "Expand workspace navigation"
            }
            onClick={() => setFocusNavExpanded(!focusNavExpanded)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
        )}
        {menuOpen && (
          <button
            type="button"
            className="mobile-nav-dismiss"
            aria-label="Dismiss navigation"
            tabIndex={-1}
            onClick={() => {
              setMenuOpen(false);
              menu.current?.focus();
            }}
          />
        )}
        <div
          className={`side-content${menuOpen ? " open" : ""}`}
          id="workspace-nav"
          ref={sidebar}
        >
          <nav aria-label="Main navigation">
            <p className="nav-label">Your workspace</p>
            {pages.slice(0, 5).map(({ id, name, icon: Icon }) => (
              <a
                className="nav-item"
                key={id}
                href={hrefFor(id)}
                aria-label={name}
                title={name}
                aria-current={page === id ? "page" : undefined}
                onClick={(e) => navigate(id, e)}
              >
                <Icon size={19} strokeWidth={1.75} aria-hidden="true" />{" "}
                <span>{name}</span>
              </a>
            ))}
          </nav>
          <div className="side-footer">
            <a
              className="nav-item"
              href="/tools/"
              aria-label="Free tools"
              title="Free tools"
            >
              <CircleHelp size={19} aria-hidden="true" />{" "}
              <span>Free tools</span>
            </a>
            <a
              className="nav-item"
              href={hrefFor("settings")}
              aria-label="Settings"
              title="Settings"
              aria-current={page === "settings" ? "page" : undefined}
              onClick={(e) => navigate("settings", e)}
            >
              <SettingsIcon size={19} aria-hidden="true" />{" "}
              <span>Settings</span>
            </a>
            <p className="side-signature">{brand.tagline}</p>
          </div>
        </div>
        <nav className="mobile-nav" aria-label="Quick navigation">
          {pages.slice(0, 3).map(({ id, name, icon: Icon }, index) => (
            <a
              key={id}
              href={hrefFor(id)}
              aria-label={
                id === "investments" ? "Goals: Life Investments" : name
              }
              aria-current={page === id ? "page" : undefined}
              onClick={(event) => navigate(id, event)}
              hidden={menuOpen}
            >
              <Icon size={20} aria-hidden="true" />
              {["Focus", "Today", "Goals"][index]}
            </a>
          ))}
          <button
            ref={menu}
            aria-label={menuOpen ? "Close navigation" : "More navigation"}
            aria-expanded={menuOpen}
            aria-controls="workspace-nav"
            className="menu-toggle icon-button"
            onClick={() => {
              setMenuOpen(!menuOpen);
              if (menuOpen) menu.current?.focus();
            }}
          >
            {menuOpen ? (
              <X aria-hidden="true" size={21} />
            ) : (
              <Menu aria-hidden="true" size={21} />
            )}
            <span>{menuOpen ? "Close" : "More"}</span>
          </button>
        </nav>
      </aside>
      <main
        className="workspace"
        id="content"
        tabIndex={-1}
        ref={main}
        inert={menuOpen}
      >
        {page !== "focus" && hiddenCompletion && (
          <div className="workspace-session-notice">
            <span role="status">{hiddenCompletion}</span>
            <a
              href={hrefFor("focus")}
              onClick={(event) => navigate("focus", event)}
            >
              Open Focus Studio
            </a>
            <button type="button" onClick={() => setHiddenCompletion("")}>
              Dismiss
            </button>
          </div>
        )}
        {storageError && (
          <div className="storage-warning" role="alert">
            {brand.name} couldn’t save to this browser. Keep this tab open and
            export a backup in Settings.
          </div>
        )}
        {!ready ? (
          <p role="status" className="workspace-loading">
            Opening your workspace…
          </p>
        ) : (
          <>
            <div hidden={page !== "focus"}>
              <Focus
                key={generation}
                generation={generation}
                sessions={workspace.sessions}
                goals={workspace.goals}
                onSession={saveSession}
                onChangeSession={changeSession}
                onHiddenCompletion={setHiddenCompletion}
                onImmersiveChange={setImmersive}
                visible={page === "focus"}
                wisdom={workspace.profile.wisdom}
                goalRequest={goalRequest}
              />
            </div>
            <Suspense
              key={generation}
              fallback={
                <p role="status" className="workspace-loading">
                  Opening this page…
                </p>
              }
            >
              {(page === "today" ||
                page === "investments" ||
                page === "visualizer") && (
                <Retention
                  page={page}
                  sessions={workspace.sessions}
                  goals={workspace.goals}
                  profile={workspace.profile}
                  events={workspace.events}
                  onGoalsChange={(change) =>
                    update(
                      (current) => ({
                        ...current,
                        goals: change(current.goals),
                      }),
                      false,
                    )
                  }
                  onProfileChange={(change, optimistic) =>
                    update(
                      (current) => ({
                        ...current,
                        profile: change(current.profile),
                      }),
                      optimistic,
                    )
                  }
                  navigateToFocus={(goalId, minutes) => {
                    setGoalRequest({
                      id: goalId,
                      minutes,
                      key: ++goalRequestSequence.current,
                    });
                    navigate("focus");
                  }}
                  onLogSession={saveSession}
                  onChangeSession={changeSession}
                />
              )}
              {page === "countdown" && (
                <>
                  <header className="workspace-heading">
                    <CalendarDays
                      className="page-mark"
                      size={26}
                      aria-hidden="true"
                    />
                    <h1>Countdown Studio</h1>
                    <p>Make room for the moments you’re looking forward to.</p>
                  </header>
                  <Countdown
                    events={workspace.events}
                    onEventsChange={(change) =>
                      update(
                        (current) => ({
                          ...current,
                          events: change(current.events),
                        }),
                        false,
                      )
                    }
                  />
                </>
              )}
            </Suspense>
            {page === "settings" && (
              <Settings
                workspace={workspace}
                generation={generation}
                replace={replace}
                update={update}
                resetFocus={() => {
                  setGoalRequest(undefined);
                  setImmersive(false);
                  setHiddenCompletion("");
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Settings({
  workspace,
  generation,
  replace,
  update,
  resetFocus,
}: {
  workspace: Workspace;
  generation: string;
  replace: (
    workspace: Workspace,
    focus?: ReturnType<typeof portableFocus>,
    list?: "grid" | "list",
  ) => Promise<string>;
  update: (change: (workspace: Workspace) => Workspace) => Promise<boolean>;
  resetFocus: () => void;
}) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState<{
    workspace: Workspace;
    focus?: ReturnType<typeof portableFocus>;
    list?: "grid" | "list";
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [reminder, setReminder] = useState(() => readLocal(reminderKey));
  let active = false;
  try {
    active =
      JSON.parse(readLocal(focusStorageKey) ?? "null")?.timer?.status ===
      "running";
  } catch {
    // Malformed local preferences do not prevent workspace backups.
  }
  const now = new Date().getTime();
  const remind =
    !active &&
    reminder !== "off" &&
    Number(reminder) > 0 &&
    now - Number(reminder) >= 30 * 86_400_000;

  function updateReminder(value: string) {
    try {
      localStorage.setItem(reminderKey, value);
      setReminder(value);
    } catch {
      setStatus(
        "Browser storage could not save your backup reminder preference.",
      );
    }
  }

  useEffect(() => {
    try {
      if (!readLocal(reminderKey))
        localStorage.setItem(reminderKey, String(Date.now()));
    } catch {
      // The workspace remains available when reminder storage is disabled.
    }
  }, [generation]);

  function download() {
    let focus: ReturnType<typeof exportFocus>;
    try {
      focus = exportFocus(generation);
    } catch {
      setStatus(
        "Focus preferences contain an invalid value. Your saved workspace was kept.",
      );
      return;
    }
    const file = new Blob(
      [
        JSON.stringify({
          version: 2,
          workspace,
          focus,
          goalView: readLocal(goalViewKey) === "list" ? "list" : "grid",
        }),
      ],
      { type: "application/json" },
    );
    if (file.size > backupLimit) {
      setStatus(
        "This workspace exceeds the 20 MiB backup limit. Keep the original browser data and contact support before migrating.",
      );
      return;
    }
    try {
      parseBackup({ version: 1, workspace });
    } catch {
      setStatus(
        "This workspace exceeds the supported backup record limits or contains invalid records. Keep the original browser data.",
      );
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mynextself-backup.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Your workspace backup was prepared.");
    if (reminder !== "off") updateReminder(String(Date.now()));
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(null);
    try {
      if (file.size > backupLimit)
        throw new Error("Choose a backup of 20 MiB or less.");
      const input = JSON.parse(await file.text());
      const workspace = parseBackup(
        input?.version === 2
          ? { version: 1, workspace: input.workspace }
          : input,
      );
      if (input.version === 2 && !["grid", "list"].includes(input.goalView))
        throw new Error("Invalid backup goal layout.");
      setPending({
        workspace,
        ...(input.version === 2 && {
          focus: portableFocus(input.focus),
          list: input.goalView,
        }),
      });
      setStatus("");
    } catch (error) {
      setStatus(
        error instanceof SyntaxError
          ? "This file is not valid JSON."
          : error instanceof Error
            ? error.message
            : "The backup could not be read.",
      );
    }
  }

  async function replaceData(backup?: NonNullable<typeof pending>) {
    if (busy) return;
    setBusy(true);
    let focus = backup?.focus;
    let list = backup?.list;
    if (backup && !focus) {
      // Version 1 had no preference payload. Keep the receiving browser's settings.
      try {
        focus = exportFocus(generation);
        list = readLocal(goalViewKey) === "list" ? "list" : "grid";
      } catch {
        setBusy(false);
        setStatus(
          "Focus preferences contain an invalid value. Your saved workspace was kept.",
        );
        return;
      }
    }
    const result = await replace(
      backup?.workspace ?? emptyWorkspace,
      focus,
      list,
    );
    setBusy(false);
    if (result === "failed") {
      setStatus(
        "Browser storage could not save the change. Your saved workspace was not replaced.",
      );
      return;
    }
    setPending(null);
    setConfirmDelete(false);
    setReminder(null);
    resetFocus();
    setStatus(
      result === "partial"
        ? "Workspace updated. Browser storage blocked changes to local preferences."
        : backup
          ? "Workspace restored."
          : `${brand.name} data cleared in this browser.`,
    );
  }

  return (
    <>
      <header className="workspace-heading">
        <SettingsIcon className="page-mark" size={26} aria-hidden="true" />
        <h1>Settings</h1>
        <p>Make {brand.name} your own and manage your local data.</p>
      </header>
      <section className="settings-section" aria-labelledby="appearance">
        <h2 id="appearance">Appearance</h2>{" "}
        <label className="settings-label">
          Your name
          <input
            maxLength={45}
            autoComplete="given-name"
            value={workspace.profile.name}
            onChange={(event) => {
              const name = event.target.value;
              void update((current) => ({
                ...current,
                profile: { ...current.profile, name },
              }));
            }}
          />
        </label>
        <label className="settings-label">
          Color theme
          <select
            value={workspace.theme}
            onChange={(e) => {
              const theme = e.target.value as Workspace["theme"];
              void update((current) => ({ ...current, theme }));
            }}
          >
            {workspaceThemes.map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>
      </section>
      <section className="settings-section" aria-labelledby="local-data">
        <h2 id="local-data">Your local data</h2>
        <p>
          Your workspace is stored in this browser. It does not sync across
          devices. Clearing browser data can permanently remove it.
        </p>
        <p>
          Backups include saved records, theme, goal layout and supported Focus
          settings. Running timers, unsaved sessions and backup reminders are
          excluded.
        </p>
        <div className="button-row">
          <button type="button" className="primary-button" onClick={download}>
            Export backup
          </button>
          <button type="button" onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
          <input
            type="file"
            accept=".json,application/json"
            ref={fileRef}
            onChange={(e) => {
              void readFile(e);
            }}
            hidden
          />
        </div>
        {remind && (
          <div className="settings-confirm">
            <p>
              It has been at least 30 days since your last backup or reminder.
            </p>
            <button type="button" onClick={() => updateReminder(String(now))}>
              Dismiss reminder
            </button>
          </div>
        )}
        <label className="settings-label">
          <input
            type="checkbox"
            checked={reminder !== "off"}
            onChange={(event) =>
              updateReminder(event.target.checked ? String(now) : "off")
            }
          />
          Show periodic backup reminders in Settings
        </label>
        {pending && (
          <div className="settings-confirm">
            <p>
              Replace your current workspace with this backup? It contains{" "}
              {pending.workspace.sessions.length} sessions,{" "}
              {pending.workspace.goals.length} goals, and{" "}
              {pending.workspace.events.length} countdowns.
            </p>
            <div className="button-row">
              <button
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => {
                  void replaceData(pending);
                }}
              >
                Replace workspace
              </button>
              <button type="button" onClick={() => setPending(null)}>
                Cancel import
              </button>
            </div>
          </div>
        )}
      </section>
      <section className="settings-section" aria-labelledby="clear-data">
        <h2 id="clear-data">Clear workspace</h2>
        <p>
          Remove sessions, personal records and preferences from this browser
          and stop any active Focus session. Downloaded backups, posters and
          previously shared links remain independent copies.
        </p>
        {confirmDelete ? (
          <div className="button-row">
            <button
              type="button"
              className="danger-button"
              disabled={busy}
              onClick={() => {
                void replaceData();
              }}
            >
              Confirm deletion
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)}>
              Cancel deletion
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="danger-button"
            onClick={() => setConfirmDelete(true)}
          >
            Delete all local data
          </button>
        )}
      </section>
      <nav aria-label="About and support" className="button-row">
        <a href="/privacy/">Privacy</a>
        <a href="/terms/">Terms</a>
        <a href="/notices/">Third-party notices</a>
        <a href="/support/">Support</a>
      </nav>
      {status && <p role="status">{status}</p>}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
