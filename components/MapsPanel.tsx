"use client";

import React from "react";
import { listMaps, uploadMap, deleteMap, type MapRow } from "@/lib/supabase/data";

type Props = { worldId: string };

export function MapsPanel({ worldId }: Props) {
  const [maps, setMaps] = React.useState<MapRow[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [name, setName] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<MapRow | null>(null);

  const refresh = React.useCallback(async () => {
    try {
      const rows = await listMaps(worldId);
      setMaps(rows);
      if (rows.length && !selected) setSelected(rows[0]);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [worldId, selected]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setError("Pick an image file first."); return; }
    if (!name.trim()) { setError("Give the map a name."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Map image must be under 10MB."); return; }
    setError(null);
    setUploading(true);
    try {
      const row = await uploadMap({ worldId, name: name.trim(), file });
      setMaps((prev) => [...prev, row]);
      setSelected(row);
      setName("");
      setFile(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this map?")) return;
    try {
      await deleteMap(id);
      setMaps((prev) => prev.filter((m) => m.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div style={container}>
      <aside style={sidebar}>
        <h2 style={{ fontSize: 18, marginBottom: 16 }}>Maps</h2>

        <form onSubmit={handleUpload} style={form}>
          <input
            type="text"
            placeholder="Map name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            style={{ color: "#9aa0ad", fontSize: 13 }}
          />
          <button type="submit" disabled={uploading} style={buttonStyle}>
            {uploading ? "Uploading…" : "Upload map"}
          </button>
          {error && <div style={errorBox}>{error}</div>}
        </form>

        <ul style={listStyle}>
          {maps.map((m) => (
            <li key={m.id}>
              <button
                onClick={() => setSelected(m)}
                style={{
                  ...itemButton,
                  background: selected?.id === m.id ? "rgba(127,219,255,0.08)" : "transparent",
                  borderColor: selected?.id === m.id ? "#7fdbff" : "#2a2f3a",
                }}
              >
                <span>{m.name}</span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDelete(m.id);
                  }}
                  style={{ color: "#e86464", fontSize: 12 }}
                >
                  Delete
                </span>
              </button>
            </li>
          ))}
          {maps.length === 0 && <li style={{ color: "#727787", fontSize: 13 }}>No maps yet.</li>}
        </ul>
      </aside>

      <main style={canvas}>
        {selected ? (
          <>
            <div style={{ color: "#9aa0ad", fontSize: 13, marginBottom: 12 }}>{selected.name}</div>
            <div style={canvasFrame}>
              <img
                src={selected.image_url}
                alt={selected.name}
                style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }}
              />
            </div>
          </>
        ) : (
          <div style={{ color: "#727787" }}>Upload a map on the left to see it here.</div>
        )}
      </main>
    </div>
  );
}

const container: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "320px 1fr",
  height: "100vh",
  background: "#0b0e14",
  color: "#eaeaea",
  fontFamily: "system-ui, sans-serif",
};

const sidebar: React.CSSProperties = {
  borderRight: "1px solid #2a2f3a",
  padding: 20,
  overflowY: "auto",
};

const canvas: React.CSSProperties = {
  padding: 24,
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  justifyContent: "flex-start",
};

const canvasFrame: React.CSSProperties = {
  flex: 1,
  border: "1px solid #2a2f3a",
  borderRadius: 8,
  background: "rgba(255,255,255,0.02)",
  overflow: "auto",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const form: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 10,
  marginBottom: 20,
};

const inputStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 6,
  border: "1px solid #2a2f3a",
  background: "#0b0e14",
  color: "#eaeaea",
  fontSize: 14,
};

const buttonStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 6,
  border: "none",
  background: "#7fdbff",
  color: "#0b0e14",
  fontWeight: 600,
  fontSize: 14,
  cursor: "pointer",
};

const listStyle: React.CSSProperties = {
  listStyle: "none",
  padding: 0,
  margin: 0,
  display: "flex",
  flexDirection: "column",
  gap: 6,
};

const itemButton: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  width: "100%",
  padding: "10px 12px",
  borderRadius: 6,
  border: "1px solid #2a2f3a",
  color: "#eaeaea",
  cursor: "pointer",
  fontSize: 14,
};

const errorBox: React.CSSProperties = {
  padding: "6px 10px",
  background: "rgba(232,100,100,0.08)",
  border: "1px solid #e86464",
  borderRadius: 6,
  fontSize: 13,
  color: "#e86464",
};
