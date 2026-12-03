import { requireRole, REGIONS, allowedRegions } from "@/lib/auth";
import { readSheets, isDelivered } from "@/lib/sheets";
import PrintButton from "./button";

export const dynamic = "force-dynamic";

const dayTitle = (d) => {
  const s = new Date(d + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Kol livreur: "tout rendu" ila ga3 commandes dyalo tlivraw, sinon x/y
function livreurChips(rows) {
  const by = {};
  for (const r of rows) {
    const k = r.livreur || "Sans livreur";
    (by[k] ||= { total: 0, done: 0 }).total++;
    if (r.status && isDelivered(r)) by[k].done++;
  }
  return Object.entries(by).map(([name, { total, done }]) => ({
    name, label: done === total ? "tout rendu" : `${done}/${total} rendu`, ok: done === total,
  }));
}

export default async function Print({ searchParams }) {
  const sp = await searchParams;
  const { profile } = await requireRole("admin", "supervisor", "staff", "printer");
  const date = sp.date || new Date().toISOString().slice(0, 10);
  let regions = allowedRegions(profile);
  if (sp.region && regions.includes(sp.region)) regions = [sp.region];

  const sheets = await readSheets(regions);
  const rows = sheets.flatMap((s) => s.rows).filter((r) => r.delivery_date === date)
    .sort((a, b) => (a.livreur || "~").localeCompare(b.livreur || "~") || a.time.localeCompare(b.time));
  const errors = sheets.filter((s) => s.error);

  return (
    <div className="print-page">
      <form className="filters no-print">
        <label>Nhar<input type="date" name="date" defaultValue={date} /></label>
        {allowedRegions(profile).length > 1 && (
          <label>Région<select name="region" defaultValue={sp.region || ""}>
            <option value="">Kolchi</option>
            {allowedRegions(profile).map((r) => <option key={r} value={r}>{REGIONS[r]}</option>)}
          </select></label>
        )}
        <button className="ghost">Afficher</button>
        <PrintButton />
      </form>
      {errors.map((s) => <div key={s.region} className="alert warn no-print">Sheet {REGIONS[s.region]}: {s.error}</div>)}

      <h2 className="print-title">{dayTitle(date)} <span>{rows.length} commandes</span></h2>
      <div className="chips">
        {livreurChips(rows).map((c) => <span key={c.name} className={`chip ${c.ok ? "ok" : "warn"}`}>{c.name} : {c.label}</span>)}
      </div>

      <table className="print-table">
        <thead><tr><th>Date</th><th>Heure</th><th>Client</th><th>Téléphone</th><th>Adresse</th><th>Commande</th><th>Montant</th><th>Paiement</th><th>Livreur</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{date.split("-").reverse().join("/")}</td><td>{r.time}</td><td>{r.client_name}</td><td>{r.phone}</td>
              <td>{r.address}</td><td><b>{r.product}</b></td><td>{r.amount != null ? `${r.amount} DH` : ""}</td>
              <td>{r.payment}</td><td>{r.livreur}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={9} className="small">Ma kayna hta commande f had nhar.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
