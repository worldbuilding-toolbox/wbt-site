"use client";

import React from "react";
import {
  alreadyMigrated,
  downloadDump,
  dumpLocalStorage,
  migrateLocalToSupabase,
  type MigrationResult,
} from "@/lib/migration";
import { getSessionUser } from "@/lib/supabase/auth";

type Stage = "loading" | "nothing" | "ready" | "backed-up" | "migrating" | "done";

export default function MigratePage() {
  const [stage, setStage] = React.useState<Stage>("loading");
  const [userId, setUserId] = React.useState<string | null>(null);
  const [counts, setCounts] = React.useState<{ worlds: number; items: number }>({
    worlds: 0,
    items: 0,
  });
  const [result, setResult] = React.useState<MigrationResult | null>(null);

  React.useEffect(() => {
    (async () => {
      const user = await getSessionUser();
      if (!user) {
        window.location.href = "/";
        return;
      }
      setUserId(user.id);

      if (alreadyMigrated(user.id)) {
        setStage("nothing");
        return;
      }

      const dump = dumpLocalStorage();
      const worlds = Array.isArray(dump.worlds) ? dump.worlds.length : 0;
      let items = 0;
      for (const b of Object.values(dump.byWorld)) {
        items += (b.eras as unknown[]).length;
        items += (b.events as unknown[]).length;
        items += (b.articles as unknown[]).length;
        items += (b.ideas as unknown[]).length;
      }
      setCounts({ worlds, items });
      setStage(worlds === 0 ? "nothing" : "ready");
    })();
  }, []);

  const handleBackup = () => {
    downloadDump(dumpLocalStorage());
    setStage("backed-up");
  };

  const handleMigrate = async () => {
    if (!userId) return;
    setStage("migrating");
    const r = await migrateLocalToSupabase(userId);
    setResult(r);
    setStage("done");
  };

  return (
    <main
      style={{
        maxWidth: 560,
        margin: "80px auto",
        padding: "0 20px",
        fontFamily: "system-ui, sans-serif",
        color: "#eaeaea",
      }}
    >
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Import your worlds</h1>

      {stage === "loading" && <p>Checking your local data…</p>}

      {stage === "nothing" && (
        <>
          <p>Nothing to import. You&rsquo;re all set.</p>
          <a href="/" style={{ color: "#7fdbff" }}>
            Go to your worlds →
          </a>
        </>
      )}

      {stage === "ready" && (
        <>
          <p>
            Found <b>{counts.worlds}</b> world{counts.worlds === 1 ? "" : "s"} with{" "}
            <b>{counts.items}</b> entr{counts.items === 1 ? "y" : "ies"} in this browser.
          </p>
          <p style={{ color: "#aaa", fontSize: 14 }}>
            Step 1 of 2 — save a backup of your local data before anything moves.
          </p>
          <button onClick={handleBackup} style={buttonStyle}>
            Download JSON backup
          </button>
        </>
      )}

      {stage === "backed-up" && (
        <>
          <p>Backup saved.</p>
          <p style={{ color: "#aaa", fontSize: 14 }}>
            Step 2 of 2 — import into your account. This runs once.
          </p>
          <button onClick={handleMigrate} style={buttonStyle}>
            Import {counts.worlds} world{counts.worlds === 1 ? "" : "s"}
          </button>
        </>
      )}

      {stage === "migrating" && <p>Importing…</p>}

      {stage === "done" && result && (
        <>
          <p>
            Imported <b>{result.worldsImported}</b> world
            {result.worldsImported === 1 ? "" : "s"} and <b>{result.itemsImported}</b>{" "}
            entr{result.itemsImported === 1 ? "y" : "ies"}.
          </p>
          {result.errors.length > 0 && (
            <details style={{ marginTop: 12 }}>
              <summary style={{ color: "#e86464" }}>
                {result.errors.length} problem{result.errors.length === 1 ? "" : "s"}
              </summary>
              <ul>
                {result.errors.map((e, i) => (
                  <li key={i} style={{ fontSize: 13, color: "#aaa" }}>
                    {e}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <a href="/" style={{ color: "#7fdbff", display: "inline-block", marginTop: 16 }}>
            Open your worlds →
          </a>
        </>
      )}
    </main>
  );
}

const buttonStyle: React.CSSProperties = {
  background: "#7fdbff",
  color: "#0b0e14",
  border: "none",
  padding: "10px 16px",
  borderRadius: 6,
  fontSize: 14,
  cursor: "pointer",
  fontWeight: 600,
};
