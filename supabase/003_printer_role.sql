-- Rôle "Prise de commande" (printer): kaychouf ghir /orders w /print, b droits admin fihom.
alter type user_role add value if not exists 'printer';
-- (run had partie f query bo7dha mn b3d l-ligne l-fou9)
-- "Prise de commande" tqder tvalidi commandes (OK / problème) b7al admin
drop policy if exists "resolutions write" on resolutions;
create policy "resolutions write" on resolutions for all
  using (my_role() in ('admin','supervisor','printer')) with check (my_role() in ('admin','supervisor','printer'));
