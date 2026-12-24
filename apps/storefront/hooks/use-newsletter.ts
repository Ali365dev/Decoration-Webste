"use client";

import { useState, type FormEvent } from "react";

export function useNewsletter(source: "home" | "footer" | "popup") {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      if (res.ok) return setStatus("done");
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not subscribe you. Try again later.");
    } catch {
      setError("Could not reach the store. Check your connection and try again.");
    }
    setStatus("idle");
  };

  return { email, setEmail, status, error, submit };
}
