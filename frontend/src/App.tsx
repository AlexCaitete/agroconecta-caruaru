import { useState } from "react";
import { Home } from "./pages/home";
import { Auth } from "./pages/auth";
import type { AuthMode } from "./pages/auth";
import { Shell } from "./pages/shell";
import { AppProvider, useApp } from "./state/store";

function Router() {
  const { session } = useApp();
  const [screen, setScreen] = useState<"home" | AuthMode>("home");
  if (session) return <Shell key={session.role} role={session.role} />;
  if (screen === "home") return <Home goAuth={(m) => setScreen(m)} />;
  return <Auth mode={screen} setMode={setScreen} />;
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  );
}
