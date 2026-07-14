-- Seed de desenvolvimento: categorias, presentes e configuracao do site.
-- NAO insere admin ficticio em auth.users. O admin sera criado manualmente e
-- promovido via UPDATE em public.profiles (role = 'admin').

-- Categorias (>= 3) -----------------------------------------------------------
insert into public.categories (name, slug, display_order) values
  ('Cozinha',       'cozinha',       1),
  ('Casa & Decoracao', 'casa-decoracao', 2),
  ('Eletronicos',   'eletronicos',   3);

-- Presentes (>= 6) ------------------------------------------------------------
-- category_id resolvido pelo slug para nao depender de UUIDs fixos.
insert into public.gifts
  (title, slug, description, purchase_url, estimated_price, category_id, status, display_order)
values
  (
    'Jogo de Panelas Antiaderente',
    'jogo-panelas-antiaderente',
    'Conjunto com 5 pecas antiaderentes, ideal para o dia a dia.',
    'https://example.com/produtos/jogo-panelas',
    499.90,
    (select id from public.categories where slug = 'cozinha'),
    'available',
    1
  ),
  (
    'Cafeteira Expresso',
    'cafeteira-expresso',
    'Cafeteira compacta para espresso e cafe coado.',
    'https://example.com/produtos/cafeteira-expresso',
    899.00,
    (select id from public.categories where slug = 'cozinha'),
    'available',
    2
  ),
  (
    'Jogo de Toalhas',
    'jogo-de-toalhas',
    'Conjunto de toalhas de banho e rosto, algodao egipcio.',
    'https://example.com/produtos/jogo-toalhas',
    189.90,
    (select id from public.categories where slug = 'casa-decoracao'),
    'available',
    3
  ),
  (
    'Luminaria de Mesa',
    'luminaria-de-mesa',
    'Luminaria LED com ajuste de intensidade e temperatura de cor.',
    'https://example.com/produtos/luminaria-mesa',
    149.00,
    (select id from public.categories where slug = 'casa-decoracao'),
    'available',
    4
  ),
  (
    'Fone de Ouvido Bluetooth',
    'fone-bluetooth',
    'Fone sem fio com cancelamento de ruido e estojo de recarga.',
    'https://example.com/produtos/fone-bluetooth',
    399.90,
    (select id from public.categories where slug = 'eletronicos'),
    'available',
    5
  ),
  (
    'Assistente Inteligente',
    'assistente-inteligente',
    'Alto-falante inteligente com assistente de voz integrado.',
    'https://example.com/produtos/assistente-inteligente',
    349.00,
    (select id from public.categories where slug = 'eletronicos'),
    'available',
    6
  );

-- Configuracao inicial do site (registro unico) ------------------------------
insert into public.site_settings
  (site_title, introduction, reservation_minutes, show_prices, show_acquired_gifts, privacy_notice)
values
  (
    'Nossa Lista de Presentes',
    'Escolha um presente da lista e reserve. Voce sera redirecionado a loja para concluir a compra.',
    60,
    true,
    true,
    'Coletamos apenas o seu nome (opcional) para identificar a reserva. Nao compartilhamos seus dados.'
  );
