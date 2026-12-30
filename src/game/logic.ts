export type ModeId = "beginner" | "intermediate" | "expert" | "noguess";

export type Tool = "open" | "flag";
export type Status = "ready" | "playing" | "won" | "lost";

export type Cell = {
  mine: boolean;
  adj: number;
  revealed: boolean;
  flagged: boolean;
  exploded: boolean;
  wrong: boolean;
};

export type Board = {
  cols: number;
  rows: number;
  mines: number;
  cells: Cell[];
  neigh: number[][];
  placed: boolean;
  status: Status;
  revealedSafe: number;
  flagCount: number;
};

export type Spec = { cols: number; rows: number; mines: number };

export type PlaySound = "none" | "open" | "flood" | "flag" | "unflag" | "chord" | "boom" | "win";

export function modeSpec(mode: ModeId, narrow: boolean): Spec {
  if (mode === "beginner") return { cols: 9, rows: 9, mines: 10 };
  if (mode === "intermediate") return { cols: 16, rows: 16, mines: 40 };
  if (mode === "expert") return narrow ? { cols: 16, rows: 30, mines: 99 } : { cols: 30, rows: 16, mines: 99 };
  return { cols: 12, rows: 12, mines: 22 };
}

function neighborList(cols: number, rows: number, index: number): number[] {
  const x = index % cols;
  const y = (index / cols) | 0;
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      out.push(ny * cols + nx);
    }
  }
  return out;
}

function buildNeighbors(cols: number, rows: number): number[][] {
  const total = cols * rows;
  const table = new Array<number[]>(total);
  for (let i = 0; i < total; i++) table[i] = neighborList(cols, rows, i);
  return table;
}

function blankCell(): Cell {
  return { mine: false, adj: 0, revealed: false, flagged: false, exploded: false, wrong: false };
}

export function createBoard(spec: Spec): Board {
  const total = spec.cols * spec.rows;
  return {
    cols: spec.cols,
    rows: spec.rows,
    mines: spec.mines,
    cells: Array.from({ length: total }, blankCell),
    neigh: buildNeighbors(spec.cols, spec.rows),
    placed: false,
    status: "ready",
    revealedSafe: 0,
    flagCount: 0,
  };
}

export function cloneBoard(board: Board): Board {
  return {
    ...board,
    cells: board.cells.map((cell) => ({ ...cell })),
    neigh: board.neigh,
  };
}

function safeZone(board: Board, index: number): Set<number> {
  return new Set([index, ...board.neigh[index]]);
}

/** Mines are placed only after the first open. The click and its neighbors stay clear. */
export function placeMines(board: Board, safeIndex: number) {
  const total = board.cols * board.rows;
  const banned = safeZone(board, safeIndex);
  const pool: number[] = [];
  for (let i = 0; i < total; i++) if (!banned.has(i)) pool.push(i);
  if (pool.length < board.mines) throw new Error("Not enough cells for the mine count");
  for (let i = 0; i < board.mines; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    const swap = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = swap;
    board.cells[pool[i]!]!.mine = true;
  }
  for (let i = 0; i < total; i++) {
    const cell = board.cells[i]!;
    if (!cell.mine) continue;
    for (const n of board.neigh[i]!) board.cells[n]!.adj++;
  }
  board.placed = true;
}

/** Iterative BFS. Opens a numbered cell alone; a zero pulls its whole clearing. */
export function revealFlood(board: Board, start: number): boolean {
  const cell = board.cells[start]!;
  if (cell.revealed || cell.flagged) return false;
  if (cell.mine) {
    cell.revealed = true;
    cell.exploded = true;
    return true;
  }
  cell.revealed = true;
  board.revealedSafe++;
  if (cell.adj !== 0) return false;
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++]!;
    if (board.cells[current]!.adj !== 0) continue;
    for (const n of board.neigh[current]!) {
      const next = board.cells[n]!;
      if (next.revealed || next.flagged || next.mine) continue;
      next.revealed = true;
      board.revealedSafe++;
      if (next.adj === 0) queue.push(n);
    }
  }
  return false;
}

function finishLoss(board: Board) {
  board.status = "lost";
  for (const cell of board.cells) {
    if (cell.mine) cell.revealed = true;
    else if (cell.flagged) cell.wrong = true;
  }
}

function finishWin(board: Board) {
  const safeTotal = board.cols * board.rows - board.mines;
  if (board.revealedSafe !== safeTotal) return false;
  board.status = "won";
  for (const cell of board.cells) {
    if (cell.mine && !cell.flagged) {
      cell.flagged = true;
      board.flagCount++;
    }
  }
  return true;
}

export function openFirst(board: Board, index: number): PlaySound {
  placeMines(board, index);
  board.status = "playing";
  const before = board.revealedSafe;
  revealFlood(board, index);
  if (finishWin(board)) return "win";
  return board.revealedSafe - before > 1 ? "flood" : "open";
}

function chord(board: Board, index: number): PlaySound {
  const cell = board.cells[index]!;
  if (!cell.revealed || cell.adj === 0) return "none";
  let flags = 0;
  const hidden: number[] = [];
  for (const n of board.neigh[index]!) {
    const near = board.cells[n]!;
    if (near.flagged) flags++;
    else if (!near.revealed) hidden.push(n);
  }
  if (flags !== cell.adj || hidden.length === 0) return "none";
  const before = board.revealedSafe;
  let boom = false;
  for (const h of hidden) {
    if (revealFlood(board, h)) boom = true;
  }
  if (boom) {
    finishLoss(board);
    return "boom";
  }
  if (finishWin(board)) return "win";
  if (board.revealedSafe === before) return "none";
  return hidden.length > 1 || board.revealedSafe - before > 1 ? "chord" : "open";
}

export function toggleFlag(board: Board, index: number): PlaySound {
  if (board.status === "won" || board.status === "lost" || !board.placed) return "none";
  const cell = board.cells[index]!;
  if (cell.revealed) return "none";
  cell.flagged = !cell.flagged;
  board.flagCount += cell.flagged ? 1 : -1;
  return cell.flagged ? "flag" : "unflag";
}

export function primaryAction(board: Board, index: number): PlaySound {
  if (board.status === "won" || board.status === "lost") return "none";
  const cell = board.cells[index]!;
  if (!board.placed) return openFirst(board, index);
  if (cell.flagged) return "none";
  if (cell.revealed) return chord(board, index);
  const before = board.revealedSafe;
  const hit = revealFlood(board, index);
  if (hit) {
    finishLoss(board);
    return "boom";
  }
  if (finishWin(board)) return "win";
  return board.revealedSafe - before > 1 ? "flood" : "open";
}

type Constraint = { cells: number[]; need: number };

type Deduction = { safe: number[]; mine: number[] } | "dead" | null;

function uniquePush(list: number[], seen: Set<number>, id: number) {
  if (seen.has(id)) return;
  seen.add(id);
  list.push(id);
}

function basicAndConstraints(board: Board): { safe: number[]; mine: number[]; constraints: Constraint[] } | "dead" {
  const safe: number[] = [];
  const mine: number[] = [];
  const seenS = new Set<number>();
  const seenM = new Set<number>();
  const constraints: Constraint[] = [];
  for (let i = 0; i < board.cells.length; i++) {
    const cell = board.cells[i]!;
    if (!cell.revealed) continue;
    if (cell.adj === 0) {
      for (const n of board.neigh[i]!) {
        const near = board.cells[n]!;
        if (!near.revealed && !near.flagged) uniquePush(safe, seenS, n);
      }
      continue;
    }
    let flagged = 0;
    const unknown: number[] = [];
    for (const n of board.neigh[i]!) {
      const near = board.cells[n]!;
      if (near.revealed) continue;
      if (near.flagged) flagged++;
      else unknown.push(n);
    }
    const need = cell.adj - flagged;
    if (need < 0 || need > unknown.length) return "dead";
    if (unknown.length === 0) continue;
    if (need === 0) {
      for (const id of unknown) uniquePush(safe, seenS, id);
      continue;
    }
    if (need === unknown.length) {
      for (const id of unknown) uniquePush(mine, seenM, id);
      continue;
    }
    constraints.push({ cells: unknown, need });
  }
  return { safe, mine, constraints };
}

function subsetDeduction(constraints: Constraint[]): Deduction {
  const safe: number[] = [];
  const mine: number[] = [];
  const seenS = new Set<number>();
  const seenM = new Set<number>();
  const sets = constraints.map((c) => new Set(c.cells));
  for (let a = 0; a < constraints.length; a++) {
    const A = constraints[a]!;
    const setA = sets[a]!;
    for (let b = 0; b < constraints.length; b++) {
      if (a === b) continue;
      const B = constraints[b]!;
      if (A.cells.length > B.cells.length) continue;
      const setB = sets[b]!;
      let subset = true;
      for (const id of A.cells) {
        if (!setB.has(id)) {
          subset = false;
          break;
        }
      }
      if (!subset) continue;
      const diffNeed = B.need - A.need;
      const diff: number[] = [];
      for (const id of B.cells) if (!setA.has(id)) diff.push(id);
      if (diffNeed < 0 || diffNeed > diff.length) return "dead";
      if (diff.length === 0) continue;
      if (diffNeed === 0) for (const id of diff) uniquePush(safe, seenS, id);
      else if (diffNeed === diff.length) for (const id of diff) uniquePush(mine, seenM, id);
    }
  }
  if (safe.length === 0 && mine.length === 0) return null;
  return { safe, mine };
}

type Csp = {
  idx: number[];
  need: number;
};

/**
 * Frontier CSP. Finds cells shared by every consistent mine layout.
 * Does not read mine positions — only numbers, flags, and the mine counter.
 * Returns null when the search is too large to finish (treat as not yet solved).
 */
function frontierDeduction(board: Board, constraints: Constraint[], budget: { nodes: number }): Deduction {
  if (constraints.length === 0) {
    const unknown: number[] = [];
    for (let i = 0; i < board.cells.length; i++) {
      const cell = board.cells[i]!;
      if (!cell.revealed && !cell.flagged) unknown.push(i);
    }
    const remaining = board.mines - board.flagCount;
    if (unknown.length === 0) return null;
    if (remaining === 0) return { safe: unknown, mine: [] };
    if (remaining === unknown.length) return { safe: [], mine: unknown };
    return null;
  }

  const groups = partition(constraints);
  const frontierIds = new Set<number>();
  for (const c of constraints) for (const id of c.cells) frontierIds.add(id);
  let unknownCount = 0;
  const interior: number[] = [];
  for (let i = 0; i < board.cells.length; i++) {
    const cell = board.cells[i]!;
    if (cell.revealed || cell.flagged) continue;
    unknownCount++;
    if (!frontierIds.has(i)) interior.push(i);
  }
  const remaining = board.mines - board.flagCount;
  const single = groups.length === 1;

  for (const group of groups) {
    const cells: number[] = [];
    const seen = new Set<number>();
    for (const c of group) for (const id of c.cells) uniquePush(cells, seen, id);
    if (cells.length > 20) continue;
    const minM = single ? Math.max(0, remaining - interior.length) : 0;
    const maxM = Math.min(cells.length, remaining);
    const forced = forcedBySearch(cells, group, minM, maxM, budget);
    if (forced === "budget") return null;
    if (forced === "dead") return "dead";
    if (forced.safe.length || forced.mine.length) return forced;
    if (single && interior.length > 0 && forced.uniqueCount != null) {
      const k = forced.uniqueCount;
      if (k === remaining) return { safe: interior, mine: [] };
      if (k + interior.length === remaining) return { safe: [], mine: interior };
    }
  }

  if (unknownCount === 0) return null;
  return null;
}

function partition(constraints: Constraint[]): Constraint[][] {
  const parent = constraints.map((_, i) => i);
  const find = (x: number): number => {
    let root = x;
    while (parent[root] !== root) root = parent[root]!;
    while (parent[x] !== root) {
      const next = parent[x]!;
      parent[x] = root;
      x = next;
    }
    return root;
  };
  const unite = (a: number, b: number) => {
    const pa = find(a);
    const pb = find(b);
    if (pa !== pb) parent[pa] = pb;
  };
  const owner = new Map<number, number>();
  constraints.forEach((c, ci) => {
    for (const cell of c.cells) {
      const prev = owner.get(cell);
      if (prev == null) owner.set(cell, ci);
      else unite(prev, ci);
    }
  });
  const groups = new Map<number, Constraint[]>();
  constraints.forEach((c, ci) => {
    const root = find(ci);
    const list = groups.get(root);
    if (list) list.push(c);
    else groups.set(root, [c]);
  });
  return [...groups.values()];
}

function forcedBySearch(
  cells: number[],
  constraints: Constraint[],
  minM: number,
  maxM: number,
  budget: { nodes: number },
): { safe: number[]; mine: number[]; uniqueCount: number | null } | "dead" | "budget" {
  const n = cells.length;
  const indexOf = new Map<number, number>();
  cells.forEach((id, i) => indexOf.set(id, i));
  const cs: Csp[] = constraints.map((c) => ({
    idx: c.cells.map((id) => indexOf.get(id)!),
    need: c.need,
  }));
  const order = cellOrder(n, cs);
  const asg = new Int8Array(n);
  asg.fill(-1);

  const search = (pin: number, pinVal: 0 | 1 | -1, lo: number, hi: number): Int8Array | "budget" | null => {
    const local = new Int8Array(asg);
    if (pin >= 0) local[pin] = pinVal;
    const found = solveOnce(local, cs, order, lo, hi, budget);
    return found;
  };

  const first = search(-1, -1, minM, maxM);
  if (first === "budget") return "budget";
  if (!first) return "dead";

  const safe: number[] = [];
  const mine: number[] = [];
  const unforced = new Set<number>();
  for (let j = 0; j < n; j++) {
    if (unforced.has(j)) continue;
    const want: 0 | 1 = first[j] === 1 ? 0 : 1;
    const alt = search(j, want, minM, maxM);
    if (alt === "budget") return "budget";
    if (!alt) {
      if (first[j] === 1) mine.push(cells[j]!);
      else safe.push(cells[j]!);
    } else {
      for (let k = 0; k < n; k++) if (alt[k] !== first[k]) unforced.add(k);
    }
  }

  let uniqueCount: number | null = null;
  if (safe.length === 0 && mine.length === 0) {
    const k1 = countAssignedMines(first);
    const lower = k1 > minM ? search(-1, -1, minM, k1 - 1) : null;
    if (lower === "budget") return "budget";
    const higher = k1 < maxM ? search(-1, -1, k1 + 1, maxM) : null;
    if (higher === "budget") return "budget";
    if (!lower && !higher) uniqueCount = k1;
  }
  return { safe, mine, uniqueCount };
}

function countAssignedMines(asg: Int8Array): number {
  let n = 0;
  for (const v of asg) if (v === 1) n++;
  return n;
}

function cellOrder(n: number, cs: Csp[]): number[] {
  const freq = new Array<number>(n).fill(0);
  for (const c of cs) for (const j of c.idx) freq[j]!++;
  return Array.from({ length: n }, (_, i) => i).sort((a, b) => freq[b]! - freq[a]! || a - b);
}

function solveOnce(
  asg: Int8Array,
  cs: Csp[],
  order: number[],
  minM: number,
  maxM: number,
  budget: { nodes: number },
): Int8Array | "budget" | null {
  const bt = (): Int8Array | "budget" | null | false => {
    if (budget.nodes <= 0) return "budget";
    budget.nodes--;
    if (!propagate(asg, cs, minM, maxM)) return false;
    let pick = -1;
    for (const j of order) {
      if (asg[j] === -1) {
        pick = j;
        break;
      }
    }
    if (pick < 0) {
      const mines = countAssignedMines(asg);
      if (mines < minM || mines > maxM) return false;
      return new Int8Array(asg);
    }
    for (const val of [1, 0] as const) {
      const snap = new Int8Array(asg);
      asg[pick] = val;
      const hit = bt();
      if (hit) return hit;
      asg.set(snap);
    }
    return false;
  };
  const hit = bt();
  if (hit === false) return null;
  return hit;
}

function propagate(asg: Int8Array, cs: Csp[], minM: number, maxM: number): boolean {
  for (let step = 0; step <= asg.length + 1; step++) {
    let changed = false;
    for (const c of cs) {
      let mines = 0;
      let unk = 0;
      for (const j of c.idx) {
        const v = asg[j]!;
        if (v === 1) mines++;
        else if (v === -1) unk++;
      }
      const need = c.need - mines;
      if (need < 0 || need > unk) return false;
      if (unk === 0) continue;
      if (need === 0 || need === unk) {
        const val: 0 | 1 = need === 0 ? 0 : 1;
        for (const j of c.idx) {
          if (asg[j] !== -1) continue;
          asg[j] = val;
          changed = true;
        }
      }
    }
    let mines = 0;
    let unk = 0;
    for (let j = 0; j < asg.length; j++) {
      if (asg[j] === 1) mines++;
      else if (asg[j] === -1) unk++;
    }
    if (mines > maxM || mines + unk < minM) return false;
    if (unk > 0 && (mines === maxM || mines + unk === minM)) {
      const val: 0 | 1 = mines === maxM ? 0 : 1;
      if (mines === maxM && mines + unk === minM && unk > 0) return false;
      for (let j = 0; j < asg.length; j++) if (asg[j] === -1) asg[j] = val;
      changed = true;
    }
    if (!changed) return true;
  }
  return false;
}

function applyDeduction(board: Board, move: { safe: number[]; mine: number[] }, verify: boolean): boolean {
  for (const id of move.mine) {
    const cell = board.cells[id]!;
    if (cell.revealed) continue;
    if (verify && !cell.mine) throw new Error("Solver flagged a safe cell");
    if (!cell.flagged) {
      cell.flagged = true;
      board.flagCount++;
    }
  }
  for (const id of move.safe) {
    const cell = board.cells[id]!;
    if (cell.revealed || cell.flagged) continue;
    if (verify && cell.mine) throw new Error("Solver opened a mine");
    if (revealFlood(board, id)) return false;
  }
  return true;
}

/** True when subset rules plus frontier search finish the board with no guess. */
export function isLogicallySolvable(source: Board, verify = false): boolean {
  const board = cloneBoard(source);
  const safeTotal = board.cols * board.rows - board.mines;
  const budget = { nodes: 250_000 };
  let guard = board.cells.length + 4;
  while (board.revealedSafe < safeTotal && guard-- > 0) {
    if (budget.nodes <= 0) return false;
    const basic = basicAndConstraints(board);
    if (basic === "dead") return false;
    let move: Deduction = null;
    if (basic.safe.length || basic.mine.length) move = { safe: basic.safe, mine: basic.mine };
    else {
      move = subsetDeduction(basic.constraints);
      if (move == null) move = frontierDeduction(board, basic.constraints, budget);
    }
    if (move == null || move === "dead") return false;
    if (move.safe.length === 0 && move.mine.length === 0) return false;
    if (!applyDeduction(board, move, verify)) return false;
  }
  return board.revealedSafe === safeTotal;
}

export type Generated = { board: Board } | { failed: true };

/**
 * Try random mine layouts around a fixed safe opening until the logical solver
 * clears the board. Synchronous; callers should chunk attempts on the UI thread.
 */
export function attemptNoGuess(spec: Spec, click: number, attempts: number): Board | null {
  for (let i = 0; i < attempts; i++) {
    const board = createBoard(spec);
    openFirst(board, click);
    if (isLogicallySolvable(board)) return board;
  }
  return null;
}
