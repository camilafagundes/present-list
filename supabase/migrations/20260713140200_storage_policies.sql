-- Politicas de acesso ao bucket gift-images.
--   Leitura: publica (imagens do catalogo).
--   Upload / alteracao / exclusao: apenas administrador ativo (is_admin()).
--
-- Decisao (revisa a ADR-007): na Etapa 3 o bucket foi criado privado para adiar
-- a decisao de acesso a esta etapa. Aqui definimos leitura publica das imagens,
-- portanto o bucket passa a public = true. As escritas continuam restritas por
-- policy em storage.objects. Ver ADR-009 em docs/ARCHITECTURE.md.
update storage.buckets set public = true where id = 'gift-images';

-- storage.objects ja possui RLS habilitada pelo Supabase; adicionamos policies.

-- Leitura publica dos objetos do bucket (anon + authenticated).
create policy "gift-images: leitura publica"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'gift-images');

-- Upload por administrador ativo.
create policy "gift-images: insert admin"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'gift-images' and public.is_admin());

-- Atualizacao por administrador ativo.
create policy "gift-images: update admin"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'gift-images' and public.is_admin())
  with check (bucket_id = 'gift-images' and public.is_admin());

-- Exclusao por administrador ativo.
create policy "gift-images: delete admin"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'gift-images' and public.is_admin());
