import type { Dictionary } from "./types.ts";

export const en: Dictionary = {
  appName: "Minesweeper",
  subtitle: "Training Minesweeper",
  source: "Source",
  description: "Training Minesweeper. Fair openings, logical no-guess boards, and quiet play on desktop and phone.",
  modes: {
    beginner: "Beginner",
    intermediate: "Intermediate",
    expert: "Expert",
    noguess: "No-Guess",
  },
  lessons: {
    beginner:
      "Work the frontier. A 1 beside a single unknown is a mine; once it is flagged, every other neighbor of that 1 is safe.",
    intermediate:
      "Look for 1-2-1. The 2 between two 1s forces the cell in front of the 2; the shared set subtracts and the wings open.",
    expert:
      "Long borders yield to subsets. When one number’s unknowns sit entirely inside another’s, the difference is already decided.",
    noguess:
      "Every cell follows from counting and set subtraction along the frontier. A 50/50 here is unfinished work, not a coin flip.",
  },
  mines: "Mines",
  mine: "Mine",
  time: "Time",
  restart: "Restart",
  open: "Open",
  flag: "Flag",
  tool: "Touch tool",
  best: "Best",
  noBest: "—",
  winOne: "win",
  winMany: "wins",
  youWin: "Clear. Every safe cell is open.",
  youLose: "The highlighted mine detonated. Crossed flags were wrong.",
  generating: "Shaping a no-guess board…",
  generateFail: "No fair board from that opening. Try another cell.",
  mute: "Mute",
  unmute: "Sound",
  language: "Language",
  controls: "Right-click or long-press flags. Tap a satisfied number to open its neighbors.",
  ready: "The first open is a safe clearing: that cell and its eight neighbors stay empty.",
  hidden: "hidden",
  empty: "empty",
  exploded: "exploded mine",
  wrongFlag: "wrong flag",
  flagged: "flagged",
  cellWhere: "Row {row}, column {col}",
  guideTitle: "How to play",
  guideGameTitle: "The game",
  guideGame:
    "Open cells. A number counts the mines touching it. A 1 with a single closed neighbor proves that neighbor is a mine; flag it, and the other closed neighbors of an adjacent 1 are safe.",
  guideTrainTitle: "What this trains",
  guideTrain:
    "Local counting, subtracting overlapping sets along the frontier, and refusing a coin flip. No-Guess boards are checked so every remaining cell follows from those rules.",
  guidePracticeTitle: "How to practice",
  guidePractice: "Beginner trains the frontier. Intermediate trains the 1-2-1. Expert trains long borders and subsets. No-Guess removes every 50/50.",
};
