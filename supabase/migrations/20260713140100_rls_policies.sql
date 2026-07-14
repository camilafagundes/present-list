-- Politicas de seguranca (RLS) para todas as tabelas + grants de tabela.
-- Modelo de papeis Supabase: anon (visitante anonimo) e authenticated (logado).
-- Admin = profile correspondente com role='admin' e is_active=true (is_admin()).
--
-- Por padrao (config auto_expose_new_tables desligado) as roles anon/authenticated
-- NAO tem privilegios nas tabelas novas; concedemos explicitamente o minimo, e a
-- RLS filtra as linhas. Escritas publicas em reservations ocorrem SOMENTE via as
-- funcoes SECURITY DEFINER (que rodam como owner e contornam a RLS).

-- ----------------------------------------------------------------------------
-- is_admin(): usada nas policies -> garantir EXECUTE para as roles de API.
-- ----------------------------------------------------------------------------
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- categories
--   Publico le apenas ativas; admin gerencia tudo.
-- ----------------------------------------------------------------------------
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

create policy categories_select_public
  on public.categories for select
  to anon, authenticated
  using (is_active = true);

create policy categories_select_admin
  on public.categories for select
  to authenticated
  using (public.is_admin());

create policy categories_insert_admin
  on public.categories for insert
  to authenticated
  with check (public.is_admin());

create policy categories_update_admin
  on public.categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy categories_delete_admin
  on public.categories for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- gifts
--   Publico le apenas ativos; admin gerencia tudo. Atualizacao publica direta
--   e PROIBIDA (status muda somente via funcoes/admin).
-- ----------------------------------------------------------------------------
grant select on public.gifts to anon, authenticated;
grant insert, update, delete on public.gifts to authenticated;

create policy gifts_select_public
  on public.gifts for select
  to anon, authenticated
  using (is_active = true);

create policy gifts_select_admin
  on public.gifts for select
  to authenticated
  using (public.is_admin());

create policy gifts_insert_admin
  on public.gifts for insert
  to authenticated
  with check (public.is_admin());

create policy gifts_update_admin
  on public.gifts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy gifts_delete_admin
  on public.gifts for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- site_settings
--   Publico le a configuracao (dados nao sensiveis); admin atualiza.
-- ----------------------------------------------------------------------------
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;

create policy site_settings_select_public
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy site_settings_update_admin
  on public.site_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- reservations (contem PII)
--   Publico NAO le nem escreve diretamente. Reservas publicas somente pelas
--   funcoes SECURITY DEFINER. Admin gerencia (ver/alterar/excluir).
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on public.reservations to authenticated;

create policy reservations_select_admin
  on public.reservations for select
  to authenticated
  using (public.is_admin());

create policy reservations_insert_admin
  on public.reservations for insert
  to authenticated
  with check (public.is_admin());

create policy reservations_update_admin
  on public.reservations for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy reservations_delete_admin
  on public.reservations for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- profiles
--   Sem acesso anonimo. Usuario le o proprio profile; admin le/gerencia todos.
--   Ninguem se autopromove: UPDATE so por admin. INSERT ocorre via trigger
--   SECURITY DEFINER (handle_new_user), sem policy publica.
-- ----------------------------------------------------------------------------
grant select, update on public.profiles to authenticated;

create policy profiles_select_self
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy profiles_select_admin
  on public.profiles for select
  to authenticated
  using (public.is_admin());

create policy profiles_update_admin
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
