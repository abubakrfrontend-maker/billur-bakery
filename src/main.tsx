import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App";
import { initData, initTelegram, tgUser } from "./lib/telegram";
import { startCustomer } from "./lib/db";
import { getState, registerCustomer, setState } from "./lib/store";

// Dev only: "?seed=<base64 JSON>" preloads the saved state, so QA screenshots can open any screen filled in.
if (import.meta.env.DEV) {
  const seed = new URLSearchParams(location.search).get("seed");
  if (seed) {
    localStorage.setItem("billur.v1", atob(seed.replace(/-/g, "+").replace(/_/g, "/")));
    location.replace(location.pathname + location.hash);
  }
}

initTelegram();
// First launch: follow the Telegram interface language (ru → Russian, everything else → Uzbek).
if (!localStorage.getItem("billur.v1") && tgUser()?.language_code === "ru") setState({ lang: "ru" });
document.documentElement.lang = getState().lang;
registerCustomer();
// With a backend: load the catalogue and, inside Telegram, sign in (the server confirms the Telegram id).
startCustomer(initData).then((uid) => { if (uid && uid !== getState().uid) setState({ uid }); }).catch((e) => console.error("[start]", e));

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
