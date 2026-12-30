import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  attemptNoGuess,
  createBoard,
  isLogicallySolvable,
  openFirst,
  primaryAction,
  toggleFlag,
  type Board,
} from "./logic.ts";

function zoneClear(board: Board, index: number) {
  const ids = [index, ...board.neigh[index]!];
  for (const id of ids) assert.equal(board.cells[id]!.mine, false);
  assert.equal(board.cells[index]!.revealed, true);
  assert.equal(board.cells[index]!.adj, 0);
  assert.ok(board.revealedSafe >= ids.length);
}

function paint(cols: number, rows: number, mines: number[], revealed: number[]): Board {
  const board = createBoard({ cols, rows, mines: mines.length });
  for (const id of mines) board.cells[id]!.mine = true;
  for (let i = 0; i < board.cells.length; i++) {
    if (!board.cells[i]!.mine) continue;
    for (const n of board.neigh[i]!) board.cells[n]!.adj++;
  }
  board.placed = true;
  board.status = "playing";
  for (const id of revealed) {
    const cell = board.cells[id]!;
    cell.revealed = true;
    if (!cell.mine) board.revealedSafe++;
  }
  return board;
}

describe("minesweeper logic", () => {
  it("floods an empty field with a queue", () => {
    const wide = createBoard({ cols: 30, rows: 16, mines: 0 });
    assert.equal(openFirst(wide, 0), "win");
    assert.equal(wide.revealedSafe, 480);
    assert.equal(wide.status, "won");
  });

  it("keeps the first click and its neighbors empty", () => {
    for (const click of [0, 40, 80]) {
      const board = createBoard({ cols: 9, rows: 9, mines: 10 });
      openFirst(board, click);
      zoneClear(board, click);
      assert.equal(board.cells.filter((cell) => cell.mine).length, 10);
    }
  });

  it("solves a 1-2-1 by subset rules and rejects a 50/50", () => {
    const pattern = paint(3, 2, [3, 5], [0, 1, 2]);
    assert.equal(pattern.cells[0]!.adj, 1);
    assert.equal(pattern.cells[1]!.adj, 2);
    assert.equal(pattern.cells[2]!.adj, 1);
    assert.equal(isLogicallySolvable(pattern, true), true);
    const guess = paint(2, 2, [2], [0, 1]);
    assert.equal(isLogicallySolvable(guess, true), false);
  });

  it("shows the exploded mine and a wrong flag", () => {
    const live = createBoard({ cols: 9, rows: 9, mines: 10 });
    openFirst(live, 40);
    const mine = live.cells.findIndex((cell, index) => cell.mine && !cell.revealed && index !== 40);
    const safeHidden = live.cells.findIndex((cell) => !cell.mine && !cell.revealed && !cell.flagged);
    assert.ok(mine >= 0 && safeHidden >= 0);
    toggleFlag(live, safeHidden);
    assert.equal(primaryAction(live, mine), "boom");
    assert.equal(live.cells[mine]!.exploded, true);
    assert.ok(live.cells.every((cell) => !cell.mine || cell.revealed));
    assert.equal(live.cells[safeHidden]!.wrong, true);
  });

  it("chords a satisfied number", () => {
    const board = paint(2, 2, [0], [1]);
    toggleFlag(board, 0);
    const before = board.revealedSafe;
    const sound = primaryAction(board, 1);
    assert.ok(board.revealedSafe > before);
    assert.ok(sound === "chord" || sound === "open" || sound === "win");
  });

  it("accepts no-guess boards that the solver can finish", () => {
    const click = 12 * 5 + 5;
    let solved = 0;
    for (let i = 0; i < 4; i++) {
      const board = attemptNoGuess({ cols: 12, rows: 12, mines: 22 }, click, 20);
      if (!board) continue;
      zoneClear(board, click);
      assert.equal(isLogicallySolvable(board, true), true);
      assert.equal(board.cells.filter((cell) => cell.mine).length, 22);
      solved += 1;
    }
    assert.ok(solved >= 3);
  });
});
