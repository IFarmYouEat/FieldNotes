import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function Login() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Sending link...");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // for invite-only flows later; safe to keep now
        shouldCreateUser: true,
        emailRedirectTo:
          typeof window !== "undefined" ? `${window.location.origin}/app` : undefined,
      },
    });

    setMsg(error ? error.message : "Check your email for the sign-in link.");
  }

  return (
    <form onSubmit={handleLogin} style={{ display: "grid", gap: 12, maxWidth: 420 }}>
      <h1>Farm Planner Login</h1>
      <input
        type="email"
        required
        placeholder="you@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit">Send magic link</button>
      {msg && <p>{msg}</p>}
    </form>
  );
}