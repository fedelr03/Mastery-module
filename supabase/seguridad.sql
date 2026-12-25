-- Permisos de la base de datos de Mastery Module.
--
-- Cómo usarlo: Supabase → SQL Editor → pegar todo → Run. Se puede correr más de una vez.
-- No borra datos ni cambia las políticas que ya existen: solo saca permisos que la app no usa.
--
-- Por qué: el navegador habla directo con la base usando la sesión del usuario. Si la política de
-- "profiles" dice "cada uno puede editar su fila", sin esto alguien puede editar también su columna
-- "role" y ponerse admin, o desbloquearse. Y si puede tocar "usage_logs", puede borrar su propio gasto
-- y saltearse el límite diario.

begin;

-- Cada usuario ve solo lo que permiten las políticas (RLS).
alter table public.profiles      enable row level security;
alter table public.study_history enable row level security;
alter table public.review_cards  enable row level security;
alter table public.usage_logs    enable row level security;

-- Sin iniciar sesión no se toca nada (el ping diario solo necesita poder leer "profiles", que le devuelve vacío).
revoke all on public.study_history, public.review_cards, public.usage_logs from anon;
revoke insert, update, delete, truncate on public.profiles from anon;

-- Perfil: el usuario solo puede cambiar su nombre y su nivel. El rol lo cambia el panel de admin desde el servidor.
revoke insert, update, delete, truncate on public.profiles from authenticated;
grant update (username, level) on public.profiles to authenticated;

-- Registro de uso: lo escribe solo el servidor.
revoke insert, update, delete, truncate on public.usage_logs from authenticated;

revoke truncate on public.study_history, public.review_cards from authenticated;

-- El email del perfil se copia solo cuando el usuario confirma el cambio, en vez de escribirlo el navegador.
create or replace function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
revoke all on function public.sync_profile_email() from public, anon, authenticated;
drop trigger if exists sync_profile_email on auth.users;
create trigger sync_profile_email after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.sync_profile_email();

commit;
