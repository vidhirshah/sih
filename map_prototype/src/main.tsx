import React from "react";
import ReactDOM from "react-dom/client";
import LeftPanel from "./components/LeftPanel";
import "./index.css";
// import "bootstrap/dist/css/bootstrap.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <LeftPanel />
  </React.StrictMode>
);