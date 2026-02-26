import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type Farm = { id: string; name: string };
type Field = {
  id: string;
  farm_id: string;
  name: string;
  acres: number | null;
  notes: string | null;
  created_at: string;
};

export default function FieldsPage() {
  const [loading, setLoading] = useState(true);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [error, setError] = useState<string>("");

  const [name, setName] = useState("");
  const [acres, setAcres] = useState("");
  const [notes, setNotes] = useState("");

  const acresNumber = useMemo(() => {
    if (!acres.trim()) return null;
    const n = Number(acres);
    return Number.isFinite(n) ? n : null;
  }, [acres]);

  async function requireSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      window.location.href = "/login";
      return null;
    }
    return data.session;
  }

  async function loadFarmAndFields() {
    setLoading(true);
    setError("");

    try {
      const session = await requireSession();
      if (!session) return;

      // 1) Get the farm(s) you belong to (single-farm assumption: take the first)
      const { data: farms, error: farmsErr } = await supabase
        .from("farms")
        .select("id,name")
        .limit(1);

      if (farmsErr) throw farmsErr;
      if (!farms || farms.length === 0) {
        setFarm(null);
        setFields([]);
        setError(
          "No farm found for your user. Did you run the bootstrap step to add yourself to farm_members?"
        );
        return;
      }

      const myFarm = farms[0];
      setFarm(myFarm);

      // 2) Load fields for that farm
      const { data: fieldRows, error: fieldsErr } = await supabase
        .from("fields")
        .select("*")
        .eq("farm_id", myFarm.id)
        .order("created_at", { ascending: false });

      if (fieldsErr) throw fieldsErr;

      setFields((fieldRows ?? []) as Field[]);
    } catch (e: any) {
      setError(e?.message ?? "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function addField(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!farm) {
      setError("No farm selected.");
      return;
    }
    if (!name.trim()) {
      setError("Field name is required.");
      return;
    }
    if (acres.trim() && acresNumber === null) {
      setError("Acres must be a number.");
      return;
    }

    const { error: insertErr } = await supabase.from("fields").insert([
      {
        farm_id: farm.id,
        name: name.trim(),
        acres: acresNumber,
        notes: notes.trim() ? notes.trim() : null,
      },
    ]);

    if (insertErr) {
      setError(insertErr.message);
      return;
    }

    setName("");
    setAcres("");
    setNotes("");
    await loadFarmAndFields();
  }

  async function deleteField(fieldId: string) {
    if (!confirm("Delete this field?")) return;
    setError("");

    const { error: delErr } = await supabase.from("fields").delete().eq("id", fieldId);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    setFields((prev) => prev.filter((f) => f.id !== fieldId));
  }

  useEffect(() => {
    loadFarmAndFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16, display: "grid", gap: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>Fields</h1>
          <p style={{ margin: "6px 0 0" }}>
            Farm: <strong>{farm?.name ?? "—"}</strong>
          </p>
        </div>

        <button
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/login";
          }}
        >
          Sign out
        </button>
      </header>

      {error && (
        <div style={{ padding: 12, border: "1px solid #f5c2c7", background: "#f8d7da" }}>
          {error}
        </div>
      )}

      <section style={{ padding: 12, border: "1px solid #ddd" }}>
        <h2 style={{ marginTop: 0 }}>Add a field</h2>
        <form onSubmit={addField} style={{ display: "grid", gap: 10, maxWidth: 520 }}>
          <label>
            Field name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="North 40" />
          </label>

          <label>
            Acres
            <input
              value={acres}
              onChange={(e) => setAcres(e.target.value)}
              placeholder="40"
              inputMode="decimal"
            />
          </label>

          <label>
            Notes
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tile intake by the road, wet spot SE corner…"
              rows={3}
            />
          </label>

          <div>
            <button type="submit" disabled={loading}>
              Add field
            </button>
          </div>
        </form>
      </section>

      <section style={{ padding: 12, border: "1px solid #ddd" }}>
        <h2 style={{ marginTop: 0 }}>Your fields</h2>

        {loading ? (
          <p>Loading…</p>
        ) : fields.length === 0 ? (
          <p>No fields yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: 8 }}>
                  Name
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: 8 }}>
                  Acres
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: 8 }}>
                  Notes
                </th>
                <th style={{ borderBottom: "1px solid #ccc", padding: 8 }} />
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f.id}>
                  <td style={{ padding: 8, borderBottom: "1px solid #eee" }}>{f.name}</td>
                  <td style={{ padding: 8, borderBottom: "1px solid #eee" }}>
                    {f.acres ?? "—"}
                  </td>
                  <td style={{ padding: 8, borderBottom: "1px solid #eee" }}>
                    {f.notes ?? ""}
                  </td>
                  <td style={{ padding: 8, borderBottom: "1px solid #eee", textAlign: "right" }}>
                    <button onClick={() => deleteField(f.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}