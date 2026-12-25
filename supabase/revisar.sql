-- Solo lectura: muestra las políticas y los permisos actuales. No cambia nada.
select 'politica' as tipo, tablename as tabla, policyname as nombre, cmd as accion, roles::text as para,
       coalesce(qual, '') as condicion, coalesce(with_check, '') as al_escribir
from pg_policies where schemaname = 'public'
union all
select 'permiso', table_name, '', string_agg(distinct privilege_type, ', '), grantee, '', ''
from information_schema.table_privileges
where table_schema = 'public' and grantee in ('anon', 'authenticated') group by table_name, grantee
union all
select 'rls', relname, '', case when relrowsecurity then 'activado' else 'APAGADO' end, '', '', ''
from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
order by 1, 2, 5;
