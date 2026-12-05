import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App";
import { initData, initTelegram, tgUser } from "./lib/telegram";
import { startCustomer } from "./lib/db";
import { setCourier } from "./courier/mode";
import { getState, registerCustomer, setState } from "./lib/store";

// Dev only: "?seed=<base64 JSON>" preloads the saved state, so QA screenshots can open any screen filled in.
if (import.meta.env.DEV) {
  const seed = new URLSearchParams(location.search).get("seed");
  if (seed) {
    localStorage.setItem("billur.v1", atob(seed.replace(/-/g, "+").replace(/_/g, "/")));
    location.replace(location.pathname + location.hash);
  }
}

// Dev only: "?local&courier" opens the courier screens on sample data (src/courier/demo.ts).
if (import.meta.env.DEV && new URLSearchParams(location.search).has("courier")) sessionStorage.setItem("billur.courierDemo", "1");
if (import.meta.env.DEV && sessionStorage.getItem("billur.courierDemo") === "1") setCourier(true);

initTelegram();
// First launch: follow the Telegram interface language (ru → Russian, everything else → Uzbek).
if (!localStorage.getItem("billur.v1") && tgUser()?.language_code === "ru") setState({ lang: "ru" });
document.documentElement.lang = getState().lang;
registerCustomer();
// With a backend: load the catalogue and, inside Telegram, sign in (the server confirms the Telegram id).
startCustomer(initData).then((me) => {
  if (me.uid && me.uid !== getState().uid) setState({ uid: me.uid });
  if (me.courier) setCourier(true);
}).catch((e) => console.error("[start]", e));

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
