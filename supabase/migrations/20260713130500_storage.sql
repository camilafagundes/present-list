-- Infraestrutura de Storage: bucket para imagens de presentes.
-- Aqui APENAS o bucket. As POLICIES de acesso a storage.objects (leitura
-- publica, upload por admin, etc.) ficam para o Prompt 4, junto das demais RLS.
--
-- Decisao: bucket criado como PRIVADO (public = false) para que TODA decisao de
-- acesso seja definida explicitamente nas policies do Prompt 4.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-images',
  'gift-images',
  false,
  5242880, -- 5 MiB
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;
