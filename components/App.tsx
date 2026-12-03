"use client";
import React from "react";
import { AuthScreen } from "./Auth";
import { Sidebar, TopBar } from "./Shell";
import { Dashboard } from "./Dashboard";
import { Timeline } from "./Timeline";
import { ArticleView } from "./Article";
import { IdeaInbox } from "./IdeaInbox";
import { Help } from "./Help";
import type { User, World } from "./store";
import {
  getCurrentUser,
  getWorlds,
  signOut,
} from "@/lib/storage";

type Screen = "dashboard" | "world";
type WorldView = "timeline" | "articles" | "ideas" | "help";

export default function App() {
  const [user, setUser] = React.useState<User | null>(null);
  const [worlds, setWorlds] = React.useState<World[]>([]);
  const [screen, setScreen] = React.useState<Screen>("dashboard");
  const [currentWorldId, setCurrentWorldId] = React.useState<string | null>(null);
  const [view, setView] = React.useState<WorldView>("timeline");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [hydrated, setHydrated] = React.useState(false);

  // Hydrate from the active backend (localStorage or Supabase) on mount.
  React.useEffect(() => {
    (async () => {
      const u = await getCurrentUser();
      if (u) {
        setUser(u);
        setWorlds(await getWorlds(u.id));
      }
      setHydrated(true);
    })();
  }, []);

  const reloadWorlds = React.useCallback(async () => {
    if (user) setWorlds(await getWorlds(user.id));
  }, [user]);

  const handleAuth = async (u: User) => {
    setUser(u);
    setWorlds(await getWorlds(u.id));
  };

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
    setWorlds([]);
    setScreen("dashboard");
    setCurrentWorldId(null);
  };

  const handleOpenWorld = (id: string) => {
    setCurrentWorldId(id);
    setScreen("world");
    setView("timeline");
    setSearchQuery("");
  };

  const handleGoToDashboard = () => {
    setScreen("dashboard");
    setCurrentWorldId(null);
    setSearchQuery("");
  };

  const handleChangeView = (v: WorldView) => {
    setView(v);
    setSearchQuery("");
  };

  const currentWorld = worlds.find((w) => w.id === currentWorldId) || null;

  if (!hydrated) {
    return null;
  }

  if (!user) {
    return <AuthScreen onAuth={handleAuth} />;
  }

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <Sidebar
        user={user}
        worlds={worlds}
        world={screen === "world" ? currentWorld : null}
        view={view}
        onGoToDashboard={handleGoToDashboard}
        onSelectWorld={handleOpenWorld}
        onChangeView={handleChangeView}
        onSignOut={handleSignOut}
      />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
        <TopBar
          world={screen === "world" ? currentWorld : null}
          view={view}
          onGoToDashboard={handleGoToDashboard}
          searchQuery={searchQuery}
          onSearch={setSearchQuery}
        />

        <div style={{ flex: 1, overflow: "auto" }}>
          {screen === "dashboard" && (
            <Dashboard
              user={user}
              worlds={worlds}
              onOpenWorld={handleOpenWorld}
              onWorldsChange={reloadWorlds}
            />
          )}

          {screen === "world" && currentWorld && (
            <>
              {view === "timeline" && (
                <Timeline
                  world={currentWorld}
                  onWorldChange={() => {
                    void reloadWorlds();
                  }}
                />
              )}
              {view === "articles" && (
                <ArticleView
                  world={currentWorld}
                  searchQuery={searchQuery}
                />
              )}
              {view === "ideas" && (
                <IdeaInbox
                  world={currentWorld}
                  searchQuery={searchQuery}
                />
              )}
              {view === "help" && (
                <Help world={currentWorld} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
