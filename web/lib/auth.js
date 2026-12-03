import { redirect } from "next/navigation";
import { supabase } from "./supabase/server";

export const ROLES = { admin: "Admin", supervisor: "Superviseur", staff: "Staff", printer: "Prise de commande" };
export const REGIONS = { casablanca: "Casablanca", rabat: "Rabat" };

export async function getProfile(opts = {}) {
  const sb = await supabase();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await sb.from("profiles").select("*").eq("id", user.id).single();
  const p = profile || { role: "staff", region: null };
  // Rôle "Prise de commande": kaychouf ghir /orders w /print
  if (p.role === "printer" && !opts.ordersPage) redirect("/orders");
  return { sb, user, profile: p };
}

export async function requireRole(...roles) {
  const ctx = await getProfile({ ordersPage: roles.includes("printer") });
  if (!roles.includes(ctx.profile.role)) redirect("/?denied=1");
  return ctx;
}

// Staff b region kaychouf ghir region dyalo
export const allowedRegions = (profile) =>
  profile.role === "staff" && profile.region ? [profile.region] : Object.keys(REGIONS);
