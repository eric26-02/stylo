-- ================================================
-- STYLO — Base de dados completa
-- Cola este SQL no Supabase > SQL Editor e corre
-- ================================================

-- Tabela de perfis (extensão do auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  created_at timestamp with time zone default now()
);

-- Quando um utilizador se regista, cria automaticamente o perfil
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Tabela de roupas
create table public.clothes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  category text not null,
  brand text,
  color text,
  image_url text,
  created_at timestamp with time zone default now()
);

-- Tabela de outfits
create table public.outfits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  occasion text,
  description text,
  image_url text,
  is_public boolean default true,
  likes_count integer default 0,
  created_at timestamp with time zone default now()
);

-- Tabela de likes
create table public.likes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  outfit_id uuid references public.outfits on delete cascade not null,
  created_at timestamp with time zone default now(),
  unique(user_id, outfit_id)
);

-- Tabela de wishlist
create table public.wishlist (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  category text,
  price text,
  shop_link text,
  notes text,
  image_url text,
  created_at timestamp with time zone default now()
);

-- ================================================
-- SEGURANÇA (Row Level Security)
-- Cada utilizadora só vê os seus dados
-- ================================================

alter table public.profiles enable row level security;
alter table public.clothes enable row level security;
alter table public.outfits enable row level security;
alter table public.likes enable row level security;
alter table public.wishlist enable row level security;

-- Profiles: cada um vê o seu, mas todos podem ver usernames
create policy "Perfis públicos" on public.profiles for select using (true);
create policy "Editar próprio perfil" on public.profiles for update using (auth.uid() = id);

-- Clothes: só a dona vê e edita
create policy "Ver próprias roupas" on public.clothes for select using (auth.uid() = user_id);
create policy "Adicionar roupas" on public.clothes for insert with check (auth.uid() = user_id);
create policy "Apagar roupas" on public.clothes for delete using (auth.uid() = user_id);

-- Outfits: a dona vê todos os seus, toda a gente vê os públicos
create policy "Ver outfits próprios" on public.outfits for select using (auth.uid() = user_id or is_public = true);
create policy "Criar outfits" on public.outfits for insert with check (auth.uid() = user_id);
create policy "Editar outfits" on public.outfits for update using (auth.uid() = user_id);
create policy "Apagar outfits" on public.outfits for delete using (auth.uid() = user_id);

-- Likes: toda a gente pode dar/tirar o seu like
create policy "Ver likes" on public.likes for select using (true);
create policy "Dar like" on public.likes for insert with check (auth.uid() = user_id);
create policy "Tirar like" on public.likes for delete using (auth.uid() = user_id);

-- Wishlist: só a dona
create policy "Ver wishlist" on public.wishlist for select using (auth.uid() = user_id);
create policy "Adicionar wishlist" on public.wishlist for insert with check (auth.uid() = user_id);
create policy "Apagar wishlist" on public.wishlist for delete using (auth.uid() = user_id);

-- ================================================
-- ATUALIZAÇÃO — Seguidores + Bio + Avatar
-- Se já correste o schema anterior, corre só isto
-- ================================================

-- Adicionar colunas em falta na tabela profiles
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists avatar_url text;

-- Tabela de seguidores
create table if not exists public.follows (
  id uuid default gen_random_uuid() primary key,
  follower_id uuid references auth.users on delete cascade not null,
  following_id uuid references auth.users on delete cascade not null,
  created_at timestamp with time zone default now(),
  unique(follower_id, following_id)
);

alter table public.follows enable row level security;
create policy "Ver follows" on public.follows for select using (true);
create policy "Seguir" on public.follows for insert with check (auth.uid() = follower_id);
create policy "Deixar de seguir" on public.follows for delete using (auth.uid() = follower_id);

-- ================================================
-- ATUALIZAÇÃO v3 — Peças ligadas a outfits
-- Corre isto no Supabase SQL Editor
-- ================================================

create table if not exists public.outfit_pieces (
  id uuid default gen_random_uuid() primary key,
  outfit_id uuid references public.outfits on delete cascade not null,
  cloth_id uuid references public.clothes on delete cascade not null
);

alter table public.outfit_pieces enable row level security;
create policy "Ver outfit_pieces" on public.outfit_pieces for select using (true);
create policy "Inserir outfit_pieces" on public.outfit_pieces for insert with check (
  exists (select 1 from public.outfits where id = outfit_id and user_id = auth.uid())
);
create policy "Apagar outfit_pieces" on public.outfit_pieces for delete using (
  exists (select 1 from public.outfits where id = outfit_id and user_id = auth.uid())
);

-- ================================================
-- ATUALIZAÃ‡ÃƒO v4 â€” Mensagens privadas por outfit
-- Corre isto no Supabase SQL Editor
-- ================================================

create table if not exists public.private_messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid constraint private_messages_sender_id_fkey references auth.users on delete cascade not null,
  recipient_id uuid constraint private_messages_recipient_id_fkey references auth.users on delete cascade not null,
  outfit_id uuid references public.outfits on delete cascade not null,
  text text not null,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

alter table public.private_messages enable row level security;
create policy "Ver mensagens próprias" on public.private_messages for select using (
  auth.uid() = sender_id or auth.uid() = recipient_id
);
create policy "Enviar mensagem" on public.private_messages for insert with check (
  auth.uid() = sender_id and sender_id <> recipient_id
);
create policy "Marcar mensagens recebidas como lidas" on public.private_messages for update using (
  auth.uid() = recipient_id
);

-- ================================================
-- ATUALIZAÇÃO v5 — Notificações + likes automáticos
-- Corre isto no Supabase SQL Editor
-- ================================================

-- Remover comentários (já não usados na app)
drop table if exists public.comments cascade;

-- Sincronizar likes_count automaticamente
create or replace function public.update_outfit_likes_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update public.outfits set likes_count = coalesce(likes_count, 0) + 1 where id = NEW.outfit_id;
    return NEW;
  elsif TG_OP = 'DELETE' then
    update public.outfits set likes_count = greatest(0, coalesce(likes_count, 0) - 1) where id = OLD.outfit_id;
    return OLD;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_like_change on public.likes;
create trigger on_like_change
  after insert or delete on public.likes
  for each row execute function public.update_outfit_likes_count();

-- Recalcular contadores existentes
update public.outfits o
set likes_count = (
  select count(*) from public.likes l where l.outfit_id = o.id
);

-- Tabela de notificações
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  actor_id uuid references auth.users on delete cascade,
  type text not null check (type in ('follow', 'like', 'message')),
  outfit_id uuid references public.outfits on delete cascade,
  message_id uuid references public.private_messages on delete cascade,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

alter table public.notifications enable row level security;

drop policy if exists "Ver notificações" on public.notifications;
drop policy if exists "Criar notificações" on public.notifications;
drop policy if exists "Marcar notificação lida" on public.notifications;

create policy "Ver notificações" on public.notifications for select using (auth.uid() = user_id);
create policy "Criar notificações" on public.notifications for insert with check (auth.uid() = actor_id);
create policy "Marcar notificação lida" on public.notifications for update using (auth.uid() = user_id);
