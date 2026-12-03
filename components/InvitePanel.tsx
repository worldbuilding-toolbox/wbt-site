"use client";

import React from "react";
import {
  createInvitation,
  deleteInvitation,
  listInvitations,
  listMembers,
  type InvitationRow,
  type MembershipRow,
} from "@/lib/supabase/data";
import { getSessionUser } from "@/lib/supabase/auth";
import type { WorldRole } from "@/lib/supabase/types";

type Props = { worldId: string };

const ROLES: { value: WorldRole; label: string; sub: string }[] = [
  { value: "gm", label: "GM", sub: "Full access, including GM-only secrets." },
  { value: "player", label: "Player", sub: "Sees what's marked visible to them." },
];

export function InvitePanel({ worldId }: Props) {
  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null);
  const [members, setMembers] = React.useState<MembershipRow[]>([]);
  const [invites, setInvites] = React.useState<InvitationRow[]>([]);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<WorldRole>("player");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const refresh = React.useCallback(async () => {
    try {
      const [m, inv] = await Promise.all([listMembers(worldId), listInvitations(worldId)]);
      setMembers(m);
      setInvites(inv);
    } catch (e) {
      const err = e as Error;
      setError(err.message);
    }
  }, [worldId]);

  React.useEffect(() => {
    (async () => {
      const u = await getSessionUser();
      setCurrentUserId(u?.id ?? null);
      await refresh();
    })();
  }, [refresh]);

  const totalSeats = members.length + invites.filter((i) => !i.accepted_at).length;
  const CAP = 20;
  const atCap = totalSeats >= CAP;

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!currentUserId) { setError("Not signed in."); return; }
    if (!email.includes("@")) { setError("That doesn't look like an email."); return; }
    if (atCap) { setError(`World is at the ${CAP}-member cap.`); return; }

    setSubmitting(true);
    try {
      await createInvitation({
        worldId,
        email,
        role,
        invitedBy: currentUserId,
      });
      setEmail("");
      await refresh();
    } catch (ex) {
      const err = ex as Error;
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await deleteInvitation(id);
      await refresh();
    } catch (ex) {
      const err = ex as Error;
      setError(err.message);
    }
  };

  return (
    <div
      style={{
        maxWidth: 560,
        padding: 32,
        fontFamily: "system-ui, sans-serif",
        color: "#eaeaea",
      }}
    >
      <h2 style={{ fontSize: 22, marginBottom: 4 }}>Invite people</h2>
      <p style={{ color: "#9aa0ad", fontSize: 14, marginBottom: 24 }}>
        {totalSeats} of {CAP} seats used in this world.
      </p>

      <form
        onSubmit={handleInvite}
        style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 32 }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="player@example.com"
            style={inputStyle}
            required
          />
        </label>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 13 }}>Role</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {ROLES.map((r) => {
              const active = role === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: `1px solid ${active ? "#7fdbff" : "#2a2f3a"}`,
                    background: active ? "rgba(127,219,255,0.08)" : "transparent",
                    color: active ? "#eaeaea" : "#9aa0ad",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{r.label}</div>
                  <div style={{ fontSize: 12, color: "#727787", marginTop: 2 }}>{r.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div style={{ padding: "8px 12px", background: "rgba(232,100,100,0.08)", border: "1px solid #e86464", borderRadius: 6, fontSize: 13, color: "#e86464" }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || atCap}
          style={{
            ...buttonStyle,
            opacity: submitting || atCap ? 0.5 : 1,
            cursor: submitting || atCap ? "not-allowed" : "pointer",
          }}
        >
          {submitting ? "Sending…" : "Send invite"}
        </button>
      </form>

      <section>
        <h3 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: "0.1em", color: "#9aa0ad", marginBottom: 12 }}>
          Members ({members.length})
        </h3>
        <ul style={listStyle}>
          {members.map((m) => (
            <li key={m.user_id} style={rowStyle}>
              <span>{m.user_id.slice(0, 8)}…</span>
              <span style={{ color: "#9aa0ad", fontSize: 13 }}>{m.role}</span>
            </li>
          ))}
          {members.length === 0 && <li style={{ color: "#727787", fontSize: 13 }}>No members yet.</li>}
        </ul>
      </section>

      <section style={{ marginTop: 28 }}>
        <h3 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: "0.1em", color: "#9aa0ad", marginBottom: 12 }}>
          Pending invites ({invites.filter((i) => !i.accepted_at).length})
        </h3>
        <ul style={listStyle}>
          {invites
            .filter((i) => !i.accepted_at)
            .map((i) => (
              <li key={i.id} style={rowStyle}>
                <span>{i.email}</span>
                <span style={{ color: "#9aa0ad", fontSize: 13 }}>{i.role}</span>
                <button
                  onClick={() => handleRevoke(i.id)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#e86464",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  Revoke
                </button>
              </li>
            ))}
          {invites.filter((i) => !i.accepted_at).length === 0 && (
            <li style={{ color: "#727787", fontSize: 13 }}>No pending invites.</li>
          )}
        </ul>
      </section>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 6,
  border: "1px solid #2a2f3a",
  background: "#0b0e14",
  color: "#eaeaea",
  fontSize: 14,
  fontFamily: "inherit",
};

const buttonStyle: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 6,
  border: "none",
  background: "#7fdbff",
  color: "#0b0e14",
  fontWeight: 600,
  fontSize: 14,
};

const listStyle: React.CSSProperties = {
  listStyle: "none",
  padding: 0,
  margin: 0,
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

const rowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "10px 12px",
  background: "rgba(255,255,255,0.02)",
  border: "1px solid #2a2f3a",
  borderRadius: 6,
  fontSize: 14,
};
