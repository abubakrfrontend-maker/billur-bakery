import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./admin.css";
import AdminApp from "./AdminApp";

const start = () => createRoot(document.getElementById("root")!).render(<StrictMode><AdminApp /></StrictMode>);

// Dev only: "?seed=name" loads qa/name.json into the database and signs in, so QA screenshots can open any page.
const seed = import.meta.env.DEV ? new URLSearchParams(location.search).get("seed") : null;
if (seed && /^[\w-]+$/.test(seed)) {
  fetch(`/qa/${seed}.json`).then((r) => r.text()).then((json) => {
    localStorage.setItem("billur.db.v1", json);
    sessionStorage.setItem("billur.admin", "1");
    location.replace(location.pathname + location.hash);
  }).catch(start);
} else start();
