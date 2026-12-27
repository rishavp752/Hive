"use client";

import React, { useState } from "react";

const inputClass =
  "w-full bg-input-bg border border-input-border text-input-text rounded-[14px] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25";
const buttonClass =
  "px-4 py-2.5 rounded-full border border-border text-sm font-medium text-text hover:bg-soft disabled:opacity-50";

export default function AccountSecurity() {
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action: "password" | "recovery-key" | "delete") => {
    if (!password) return setMessage("Enter your current password first.");
    if (action === "delete" && !window.confirm("Delete your account and all your data? This cannot be undone.")) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/auth/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, password, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMessage(data.error || "Request failed.");
      if (action === "delete") {
        window.location.href = "/";
      } else if (action === "recovery-key") {
        setRecoveryKey(data.recoveryKey);
        setMessage("Save this new key now. The old one no longer works.");
      } else {
        setPassword("");
        setNewPassword("");
        setMessage(data.message);
      }
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-10 pt-8 border-t border-border space-y-3">
      <h2 className="font-display text-lg font-semibold text-text">Account security</h2>
      <input
        type="password"
        aria-label="Current password"
        placeholder="Current password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
      />
      <input
        type="password"
        aria-label="New password"
        placeholder="New password (min 8 characters)"
        autoComplete="new-password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        className={inputClass}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => run("password")} className={buttonClass}>
          Change password
        </button>
        <button type="button" disabled={busy} onClick={() => run("recovery-key")} className={buttonClass}>
          New recovery key
        </button>
        <button type="button" disabled={busy} onClick={() => run("delete")} className={`${buttonClass} !text-coral`}>
          Delete account
        </button>
      </div>
      {message && <p role="status" className="text-xs text-muted">{message}</p>}
      {recoveryKey && <p className="font-mono text-sm text-text break-all select-all">{recoveryKey}</p>}
    </section>
  );
}
