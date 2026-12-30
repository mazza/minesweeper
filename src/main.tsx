import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Game } from "@/components/game";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <Game />
  </StrictMode>,
);
