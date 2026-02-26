import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function AppHome() {
  const [status, setStatus] = useState("Checking session...");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (!u) {
        setStatus("Not logged in. Go to /login.");
        return;
      }
      setUserId(u.id);
      setStatus("Logged in!");
    });
  }, []);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <h1>Dashboard</h1>
      <p>{status}</p>
      {userId && <code>User ID: {userId}</code>}
      <button
        onClick={async () => {
          await supabase.auth.signOut();
          location.href = "/login";
        }}
      >
        Sign out
      </button>
    </div>
  );
}