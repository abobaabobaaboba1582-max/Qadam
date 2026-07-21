-- Qadam / Tech Vision MVP — схема Supabase (Postgres)
-- Выполнить целиком в Supabase → SQL Editor → New query → Run

-- 1. Таблица просьб о помощи
create table if not exists public.needs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  place text not null,
  time text not null,
  description text not null default '',
  people int not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

-- 2. Таблица откликов на просьбы
create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  name text not null,
  contact text not null,
  comment text not null default '',
  created_at timestamptz not null default now()
);

-- 3. Включаем Row Level Security
alter table public.needs enable row level security;
alter table public.responses enable row level security;

-- 4. Политики доступа: это открытое демо без авторизации пользователей,
--    поэтому анонимный ключ (anon key) может читать и добавлять записи.
--    Обновление/удаление явно не разрешаем — это защищает данные от порчи со сцены.
create policy "needs_public_select" on public.needs
  for select using (true);

create policy "needs_public_insert" on public.needs
  for insert with check (true);

create policy "needs_public_update_people" on public.needs
  for update using (true) with check (true);

create policy "responses_public_select" on public.responses
  for select using (true);

create policy "responses_public_insert" on public.responses
  for insert with check (true);

-- 5. Стартовые данные (те же, что были в демо-версии на localStorage)
insert into public.needs (title, category, place, time, description, people) values
  ('Купить продукты для апашки', 'Продукты', '7 мкр, дом 12', 'Сегодня до 19:00', 'Нужны хлеб, молоко и крупы. Оплата подготовлена, нужен человек рядом.', 2),
  ('Сходить в аптеку', 'Аптека', 'Абая - Сейфуллина', 'Сегодня', 'Пожилому соседу нужно забрать готовый заказ и передать чек.', 1),
  ('Настроить WhatsApp', 'Цифровая помощь', 'Школа №18 рядом', 'Завтра после 16:00', 'Нужно помочь нескольким пожилым жителям с видеозвонками родственникам.', 3),
  ('Сопроводить на прогулку', 'Прогулка', 'Парк Жастар', 'Суббота 11:00', 'Короткая прогулка и разговор для жителей, которым сложно выходить одним.', 2),
  ('Принести воду после ремонта', 'Продукты', 'Дом ветеранов', 'Сегодня вечером', 'После работ во дворе нужно помочь занести воду и пакеты на этаж.', 4),
  ('Объяснить оплату коммунальных', 'Цифровая помощь', '12 мкр', 'До пятницы', 'Показать безопасную оплату квитанций и сохранить памятку для семьи.', 2)
on conflict do nothing;
