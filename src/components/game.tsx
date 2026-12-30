import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Bomb, Flag, RotateCcw, Volume2, VolumeX, Check } from "lucide-react";
import {
  LOCALE_IDS,
  LOCALE_LABEL,
  LOCALE_SHORT,
  detectLocale,
  dictionaries,
  type Dictionary,
  type LocaleId,
  type ModeId,
} from "@/i18n";
import { playSound, resumeAudio, syncMute, unlockAudio, type SoundName } from "@/game/audio";
import {
  cloneBoard,
  createBoard,
  modeSpec,
  primaryAction,
  toggleFlag,
  attemptNoGuess,
  type Board,
  type Cell,
  type PlaySound,
  type Spec,
  type Status,
} from "@/game/logic";
import { loadPersisted, savePersisted, type Persisted } from "@/game/storage";

const MODES: ModeId[] = ["beginner", "intermediate", "expert", "noguess"];

function viewportNarrow(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 720px)").matches;
}
const NUMBER_CLASS = ["", "text-n1", "text-n2", "text-n3", "text-n4", "text-n5", "text-n6", "text-n7", "text-n8"] as const;

declare global {
  interface Window {
    __ms?: {
      status: Status;
      revealed: number;
      cols: number;
      rows: number;
      placed: boolean;
      flags: number;
      mode: ModeId;
      locale: LocaleId;
      busy: boolean;
    };
  }
}

function formatClock(totalSeconds: number): string {
  const capped = Math.min(Math.max(0, totalSeconds), 99 * 60 + 59);
  const m = Math.floor(capped / 60);
  const s = capped % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatMines(n: number): string {
  if (n < 0) return String(n);
  return String(n).padStart(3, "0");
}

function cellSize(cols: number, narrow: boolean): string {
  if (cols <= 9) return narrow ? "size-9 text-base" : "size-10 text-base";
  if (cols <= 12) return narrow ? "size-8 text-sm" : "size-9 text-base";
  return "size-8 text-sm";
}

function cellLabel(cell: Cell, t: Dictionary, cols: number, index: number): string {
  const where = t.cellWhere.replace("{row}", String(Math.floor(index / cols) + 1)).replace("{col}", String((index % cols) + 1));
  let state = t.hidden;
  if (cell.exploded) state = t.exploded;
  else if (cell.wrong) state = t.wrongFlag;
  else if (cell.flagged) state = t.flagged;
  else if (cell.revealed && cell.mine) state = t.mine;
  else if (cell.revealed && cell.adj === 0) state = t.empty;
  else if (cell.revealed) state = String(cell.adj);
  return `${where}, ${state}`;
}

function faceClass(cell: Cell): string {
  if (cell.exploded) return "cell-boom";
  if (cell.wrong) return "cell-wrong";
  if (cell.revealed) return "cell-open";
  return "cell-hid";
}

function CellFace({ cell }: { cell: Cell }) {
  if (cell.exploded) return <Bomb className="size-4" aria-hidden strokeWidth={2.25} />;
  if (cell.wrong) {
    return (
      <span className="relative text-danger" aria-hidden>
        <Flag className="size-3.5" strokeWidth={2.25} />
        <span className="absolute top-1/2 left-0 h-0.5 w-full -rotate-45 bg-danger" />
      </span>
    );
  }
  if (cell.flagged) return <Flag className="size-3.5 text-accent" aria-hidden strokeWidth={2.25} />;
  if (!cell.revealed) return null;
  if (cell.mine) return <Bomb className="size-3.5 text-faint" aria-hidden strokeWidth={2.25} />;
  if (cell.adj === 0) return null;
  return <span className={NUMBER_CLASS[cell.adj]}>{cell.adj}</span>;
}

const CellButton = memo(function CellButton({
  cell,
  index,
  sizeClass,
  label,
  onPrimary,
  onFlag,
}: {
  cell: Cell;
  index: number;
  sizeClass: string;
  label: string;
  onPrimary: (index: number) => void;
  onFlag: (index: number) => void;
}) {
  const timer = useRef<number | null>(null);
  const long = useRef(false);
  const origin = useRef({ x: 0, y: 0 });
  const clear = () => {
    if (timer.current != null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => clear, []);

  return (
    <button
      type="button"
      data-idx={index}
      data-state={cell.exploded ? "exploded" : cell.wrong ? "wrong" : cell.flagged ? "flag" : cell.revealed ? "open" : "hidden"}
      aria-label={label}
      className={`cell ${sizeClass} ${faceClass(cell)} focus-visible:ring-accent focus-visible:ring-2 focus-visible:ring-inset`}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.pointerType === "mouse" || cell.revealed) return;
        long.current = false;
        origin.current = { x: event.clientX, y: event.clientY };
        clear();
        timer.current = window.setTimeout(() => {
          long.current = true;
          onFlag(index);
        }, 420);
      }}
      onPointerMove={(event) => {
        const dx = event.clientX - origin.current.x;
        const dy = event.clientY - origin.current.y;
        if (dx * dx + dy * dy > 64) clear();
      }}
      onPointerUp={clear}
      onPointerCancel={clear}
      onContextMenu={(event) => {
        event.preventDefault();
        clear();
        long.current = false;
        onFlag(index);
      }}
      onClick={(event) => {
        if (long.current) {
          event.preventDefault();
          long.current = false;
          return;
        }
        onPrimary(index);
      }}
    >
      <CellFace cell={cell} />
    </button>
  );
});

function ClockReadout({ ms, label }: { ms: number; label: string }) {
  const sec = Math.floor(Math.max(0, ms) / 1000);
  return (
    <div className="flex w-16 flex-col items-center">
      <span className="text-xs tracking-wide text-faint uppercase">{label}</span>
      <span className="text-2xl font-semibold text-fg tabular-nums">{formatClock(sec)}</span>
    </div>
  );
}

export function Game() {
  const [locale, setLocale] = useState<LocaleId>("en");
  const [persisted, setPersisted] = useState<Persisted>(loadPersisted);
  const [narrow, setNarrow] = useState(viewportNarrow);
  const [mode, setMode] = useState<ModeId>(() => loadPersisted().mode);
  const [tool, setTool] = useState<"open" | "flag">("open");
  const [board, setBoard] = useState<Board>(() => createBoard(modeSpec(loadPersisted().mode, viewportNarrow())));
  const [clockMs, setClockMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [generateFailed, setGenerateFailed] = useState(false);
  const [muted, setMuted] = useState(() => loadPersisted().muted);

  const boardRef = useRef(board);
  boardRef.current = board;
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const narrowRef = useRef(narrow);
  narrowRef.current = narrow;
  const job = useRef(0);
  const noted = useRef(false);
  const elapsedRef = useRef(0);
  const sinceRef = useRef<number | null>(null);
  const t = dictionaries[locale];

  useEffect(() => {
    const stored = loadPersisted();
    const isNarrow = window.matchMedia("(max-width: 720px)").matches;
    const languages = navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
    const nextLocale = stored.locale ?? detectLocale(languages);
    setPersisted(stored);
    setLocale(nextLocale);
    setMuted(stored.muted);
    syncMute(stored.muted);
    setNarrow(isNarrow);
    setMode(stored.mode);
    const next = createBoard(modeSpec(stored.mode, isNarrow));
    boardRef.current = next;
    setBoard(next);
    const mq = window.matchMedia("(max-width: 720px)");
    const onResize = () => setNarrow(mq.matches);
    mq.addEventListener("change", onResize);
    const onVis = () => {
      if (document.visibilityState === "visible") resumeAudio();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.appName;
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.description);
  }, [locale, t.appName, t.description]);

  useEffect(() => {
    if (board.status !== "ready" || mode !== "expert") return;
    const spec = modeSpec("expert", narrow);
    if (spec.cols === board.cols && spec.rows === board.rows) return;
    const next = createBoard(spec);
    boardRef.current = next;
    setBoard(next);
  }, [narrow, mode, board.status, board.cols, board.rows]);

  useEffect(() => {
    window.__ms = {
      status: board.status,
      revealed: board.revealedSafe,
      cols: board.cols,
      rows: board.rows,
      placed: board.placed,
      flags: board.flagCount,
      mode,
      locale,
      busy,
    };
  }, [board, mode, locale, busy]);

  useEffect(() => {
    const publish = () => {
      const extra = sinceRef.current != null ? Date.now() - sinceRef.current : 0;
      setClockMs(elapsedRef.current + extra);
    };
    const freeze = () => {
      if (sinceRef.current != null) {
        elapsedRef.current += Date.now() - sinceRef.current;
        sinceRef.current = null;
      }
      setClockMs(elapsedRef.current);
    };
    if (board.status === "ready") {
      elapsedRef.current = 0;
      sinceRef.current = null;
      setClockMs(0);
      return;
    }
    if (board.status === "won" || board.status === "lost") {
      freeze();
      return;
    }
    if (!document.hidden && sinceRef.current == null) sinceRef.current = Date.now();
    publish();
    const id = window.setInterval(publish, 200);
    const onVis = () => {
      if (document.hidden) freeze();
      else if (sinceRef.current == null) {
        sinceRef.current = Date.now();
        publish();
      }
      if (document.visibilityState === "visible") resumeAudio();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [board.status]);

  useEffect(() => {
    if (board.status !== "won") {
      noted.current = false;
      return;
    }
    if (noted.current) return;
    noted.current = true;
    const sec = Math.floor(elapsedRef.current / 1000);
    setPersisted((current) => {
      const row = current.stats[mode];
      const stats = {
        ...current.stats,
        [mode]: {
          wins: row.wins + 1,
          best: row.best == null ? sec : Math.min(row.best, sec),
        },
      };
      const updated = { ...current, stats };
      savePersisted(updated);
      return updated;
    });
  }, [board.status, mode]);

  const commit = useCallback((next: Board, sound: PlaySound) => {
    boardRef.current = next;
    setBoard(next);
    if (sound !== "none") playSound(sound as SoundName);
  }, []);

  const reset = useCallback(
    (nextMode: ModeId, isNarrow: boolean) => {
      job.current += 1;
      setBusy(false);
      setGenerateFailed(false);
      elapsedRef.current = 0;
      sinceRef.current = null;
      setClockMs(0);
      const next = createBoard(modeSpec(nextMode, isNarrow));
      boardRef.current = next;
      setBoard(next);
    },
    [],
  );

  const chooseMode = (nextMode: ModeId) => {
    setMode(nextMode);
    reset(nextMode, narrowRef.current);
    setPersisted((current) => {
      const updated = { ...current, mode: nextMode };
      savePersisted(updated);
      return updated;
    });
  };

  const chooseLocale = (next: LocaleId) => {
    setLocale(next);
    setPersisted((current) => {
      const updated = { ...current, locale: next };
      savePersisted(updated);
      return updated;
    });
  };

  const toggleMute = () => {
    unlockAudio();
    setMuted((current) => {
      const next = !current;
      syncMute(next);
      setPersisted((stored) => {
        const updated = { ...stored, muted: next };
        savePersisted(updated);
        return updated;
      });
      return next;
    });
  };

  const doFlag = (index: number) => {
    unlockAudio();
    if (busy) return;
    const current = boardRef.current;
    if (!current.placed || current.status === "won" || current.status === "lost") return;
    const next = cloneBoard(current);
    const sound = toggleFlag(next, index);
    commit(next, sound);
  };

  const doOpen = (index: number) => {
    unlockAudio();
    if (busy) return;
    const current = boardRef.current;
    if (current.status === "won" || current.status === "lost") return;
    const cell = current.cells[index];
    if (!cell) return;
    if (!current.placed) {
      if (modeRef.current === "noguess") {
        void generate(index);
        return;
      }
      const next = cloneBoard(current);
      const sound = primaryAction(next, index);
      commit(next, sound);
      return;
    }
    if (toolRef.current === "flag" && !cell.revealed) {
      doFlag(index);
      return;
    }
    const next = cloneBoard(current);
    const sound = primaryAction(next, index);
    commit(next, sound);
  };

  async function generate(index: number) {
    const id = ++job.current;
    const spec: Spec = modeSpec("noguess", narrowRef.current);
    setBusy(true);
    setGenerateFailed(false);
    let attempts = 0;
    while (attempts < 200) {
      if (job.current !== id) return;
      const sliceEnd = performance.now() + 12;
      let found: Board | null = null;
      while (attempts < 200 && performance.now() < sliceEnd) {
        attempts += 1;
        found = attemptNoGuess(spec, index, 1);
        if (found) break;
      }
      if (found) {
        if (job.current !== id) return;
        setBusy(false);
        const opened = found.revealedSafe;
        commit(found, found.status === "won" ? "win" : opened > 9 ? "flood" : "open");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    if (job.current !== id) return;
    setBusy(false);
    setGenerateFailed(true);
  }

  const api = useRef({ open: doOpen, flag: doFlag });
  api.current.open = doOpen;
  api.current.flag = doFlag;
  const onPrimary = useCallback((index: number) => api.current.open(index), []);
  const onFlag = useCallback((index: number) => api.current.flag(index), []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { cols, rows } = boardRef.current;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "ArrowUp" && key !== "ArrowDown" && key !== "f" && key !== "F") {
      return;
    }
    const active = document.activeElement;
    const idxAttr = active instanceof HTMLElement ? active.dataset.idx : undefined;
    if (key === "f" || key === "F") {
      if (idxAttr == null) return;
      event.preventDefault();
      onFlag(Number(idxAttr));
      return;
    }
    event.preventDefault();
    const current = idxAttr != null ? Number(idxAttr) : 0;
    const x = current % cols;
    const y = Math.floor(current / cols);
    const nx = key === "ArrowLeft" ? Math.max(0, x - 1) : key === "ArrowRight" ? Math.min(cols - 1, x + 1) : x;
    const ny = key === "ArrowUp" ? Math.max(0, y - 1) : key === "ArrowDown" ? Math.min(rows - 1, y + 1) : y;
    const next = ny * cols + nx;
    document.querySelector<HTMLButtonElement>(`[data-idx="${next}"]`)?.focus();
  };

  const left = board.mines - board.flagCount;
  const stats = persisted.stats[mode];
  const sizeClass = cellSize(board.cols, narrow);
  const statusText = generateFailed
    ? t.generateFail
    : busy
      ? t.generating
      : board.status === "won"
        ? t.youWin
        : board.status === "lost"
          ? t.youLose
          : board.status === "ready"
            ? t.ready
            : t.controls;
  const statusTone = generateFailed || board.status === "lost" ? "text-danger" : board.status === "won" ? "text-ok" : "text-muted";

  return (
    <main className="shell mx-auto flex min-h-dvh max-w-5xl flex-col gap-2 px-3 sm:gap-3 sm:px-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display truncate text-xl leading-none text-balance text-fg sm:text-2xl">{t.appName}</h1>
          <p className="mt-1 truncate text-sm text-muted">{t.subtitle}</p>
          <p className="mt-1 text-xs">
            <a
              className="text-muted underline decoration-line underline-offset-2 hover:text-accent"
              href="https://github.com/mazza/minesweeper"
            >
              {t.source}
            </a>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1" role="group" aria-label={t.language}>
          {LOCALE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={locale === id}
              aria-label={LOCALE_LABEL[id]}
              onClick={() => chooseLocale(id)}
              className={`h-11 w-11 rounded-lg text-sm font-semibold ${locale === id ? "bg-accent text-accent-ink" : "text-muted"}`}
            >
              {LOCALE_SHORT[id]}
            </button>
          ))}
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-lg text-muted"
            aria-pressed={muted}
            aria-label={muted ? t.unmute : t.mute}
            onClick={toggleMute}
          >
            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </button>
        </div>
      </header>

      <section className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2">
        <div className="flex w-16 flex-col items-center">
          <span className="text-xs tracking-wide text-faint uppercase">{t.mines}</span>
          <span className={`text-2xl font-semibold tabular-nums ${left < 0 ? "text-danger" : "text-fg"}`}>{formatMines(left)}</span>
        </div>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full bg-surface-2 text-fg ring-1 ring-line"
          aria-label={t.restart}
          onClick={() => reset(mode, narrow)}
        >
          {board.status === "won" ? (
            <Check className="size-5 text-ok" />
          ) : board.status === "lost" ? (
            <Bomb className="size-5 text-danger" />
          ) : (
            <RotateCcw className="size-5" />
          )}
        </button>
        <ClockReadout ms={clockMs} label={t.time} />
      </section>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label={t.appName}>
        {MODES.map((id) => {
          const spec = modeSpec(id, narrow);
          const active = id === mode;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              disabled={busy}
              onClick={() => chooseMode(id)}
              className={`h-12 rounded-lg px-2 leading-tight ${active ? "bg-accent text-accent-ink" : "bg-surface text-fg"} disabled:opacity-60`}
            >
              <span className="block text-sm font-semibold">{t.modes[id]}</span>
              <span className={`block text-xs tabular-nums ${active ? "opacity-75" : "text-faint"}`}>
                {spec.cols}×{spec.rows} · {spec.mines}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t.tool}>
        <button
          type="button"
          aria-pressed={tool === "open"}
          onClick={() => setTool("open")}
          className={`h-11 rounded-lg text-sm font-semibold ${tool === "open" ? "bg-accent text-accent-ink" : "bg-surface text-muted"}`}
        >
          {t.open}
        </button>
        <button
          type="button"
          aria-pressed={tool === "flag"}
          onClick={() => setTool("flag")}
          className={`h-11 rounded-lg text-sm font-semibold ${tool === "flag" ? "bg-accent text-accent-ink" : "bg-surface text-muted"}`}
        >
          {t.flag}
        </button>
      </div>

      <div className="space-y-1">
        <p className="text-sm text-pretty text-fg">{t.lessons[mode]}</p>
        <p className={`text-sm text-pretty ${statusTone}`} aria-live="polite">
          {statusText}
        </p>
      </div>

      <div className="relative">
        <div className="board-scroll overflow-x-auto rounded-lg border border-line bg-bg-deep" onKeyDown={onKeyDown}>
          <div className="flex min-w-full">
            <div
              role="group"
              aria-label={t.appName}
              aria-busy={busy}
              className="m-auto grid gap-0.5 p-2"
              style={{ gridTemplateColumns: `repeat(${board.cols}, auto)` }}
            >
              {board.cells.map((cell, index) => (
                <CellButton
                  key={index}
                  cell={cell}
                  index={index}
                  sizeClass={sizeClass}
                  label={cellLabel(cell, t, board.cols, index)}
                  onPrimary={onPrimary}
                  onFlag={onFlag}
                />
              ))}
            </div>
          </div>
        </div>
        {busy ? (
          <div className="absolute inset-0 grid place-items-center bg-bg-deep px-6 text-center">
            <p className="text-sm text-fg">{t.generating}</p>
          </div>
        ) : null}
      </div>

      <details className="rounded-lg bg-surface px-3 py-2">
        <summary className="text-sm font-semibold text-fg">{t.guideTitle}</summary>
        <div className="mt-2 space-y-2 text-sm text-pretty text-muted">
          <p>
            <span className="font-semibold text-fg">{t.guideGameTitle}. </span>
            {t.guideGame}
          </p>
          <p>
            <span className="font-semibold text-fg">{t.guideTrainTitle}. </span>
            {t.guideTrain}
          </p>
          <p>
            <span className="font-semibold text-fg">{t.guidePracticeTitle}. </span>
            {t.guidePractice}
          </p>
        </div>
      </details>

      <p className="text-center text-sm text-muted tabular-nums">
        {t.best} {stats.best == null ? t.noBest : formatClock(stats.best)}
        <span className="text-faint"> · </span>
        {stats.wins} {stats.wins === 1 ? t.winOne : t.winMany}
      </p>
    </main>
  );
}
