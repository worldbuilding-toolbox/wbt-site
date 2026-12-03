"use client";

import React from "react";

export type Visibility = "world" | "gm_only" | "custom";

export type VisibilityValue = {
  level: Visibility;
  // Only used when `level === "custom"`. User IDs of profiles who can see
  // this row in addition to any GM/owner (who always can).
  visibleTo: string[];
};

export type MemberOption = { id: string; label: string };

type Props = {
  value: VisibilityValue;
  onChange: (next: VisibilityValue) => void;
  // Members of the world other than the current user and GMs — the picker
  // only lists people whose visibility could actually change.
  members?: MemberOption[];
  compact?: boolean;
};

const LEVEL_META: Record<Visibility, { title: string; sub: string; chip: string }> = {
  world: {
    title: "Everyone in the world",
    sub: "All members can read this.",
    chip: "World",
  },
  gm_only: {
    title: "GMs only",
    sub: "Hidden from players.",
    chip: "GM",
  },
  custom: {
    title: "Specific people",
    sub: "Pick who can see it.",
    chip: "Custom",
  },
};

export function VisibilitySelector({ value, onChange, members = [], compact }: Props) {
  const toggleMember = (id: string) => {
    const has = value.visibleTo.includes(id);
    onChange({
      ...value,
      visibleTo: has ? value.visibleTo.filter((v) => v !== id) : [...value.visibleTo, id],
    });
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
        fontFamily: "var(--font-sans, system-ui, sans-serif)",
        fontSize: compact ? 13 : 14,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 8,
        }}
      >
        {(Object.keys(LEVEL_META) as Visibility[]).map((level) => {
          const active = value.level === level;
          const meta = LEVEL_META[level];
          return (
            <button
              key={level}
              type="button"
              onClick={() =>
                onChange({
                  level,
                  visibleTo: level === "custom" ? value.visibleTo : [],
                })
              }
              style={{
                padding: compact ? "8px 10px" : "10px 12px",
                borderRadius: 8,
                border: `1px solid ${active ? "var(--accent, #7fdbff)" : "var(--border, #2a2f3a)"}`,
                background: active ? "rgba(127,219,255,0.08)" : "transparent",
                color: active ? "var(--fg, #eaeaea)" : "var(--fg-secondary, #9aa0ad)",
                cursor: "pointer",
                textAlign: "left",
                transition: "background 120ms, border-color 120ms, color 120ms",
              }}
              aria-pressed={active}
            >
              <div style={{ fontWeight: 600 }}>{meta.title}</div>
              <div style={{ fontSize: 12, color: "var(--fg-muted, #727787)", marginTop: 2 }}>
                {meta.sub}
              </div>
            </button>
          );
        })}
      </div>

      {value.level === "custom" && (
        <div
          style={{
            border: "1px solid var(--border, #2a2f3a)",
            borderRadius: 8,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            maxHeight: 220,
            overflowY: "auto",
          }}
        >
          {members.length === 0 ? (
            <div style={{ fontSize: 12, color: "var(--fg-muted, #727787)" }}>
              No additional members to list — invite players to make them pickable.
            </div>
          ) : (
            members.map((m) => {
              const checked = value.visibleTo.includes(m.id);
              return (
                <label
                  key={m.id}
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMember(m.id)}
                    style={{ accentColor: "var(--accent, #7fdbff)" }}
                  />
                  <span>{m.label}</span>
                </label>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export function VisibilityChip({ level }: { level: Visibility }) {
  const meta = LEVEL_META[level];
  const palette: Record<Visibility, { bg: string; fg: string }> = {
    world: { bg: "rgba(106,214,163,0.12)", fg: "#6ad6a3" },
    gm_only: { bg: "rgba(240,184,96,0.12)", fg: "#f0b860" },
    custom: { bg: "rgba(127,219,255,0.12)", fg: "#7fdbff" },
  };
  const { bg, fg } = palette[level];
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        fontSize: 11,
        fontFamily: "var(--font-mono, ui-monospace, monospace)",
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        borderRadius: 999,
        background: bg,
        color: fg,
      }}
    >
      {meta.chip}
    </span>
  );
}
