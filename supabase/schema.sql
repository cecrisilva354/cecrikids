-- =====================================================================
-- CECRI KIDS — banco de dados (Supabase)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em Run.
-- ATENÇÃO: este arquivo começa apagando as tabelas de teste (veja LIMPEZA).
--
-- DIRETOR: só pode existir 1. Não há código para ele: a PRIMEIRA pessoa que
-- se cadastrar como Diretor (tela Cadastre → Diretor) vira o diretor, e o banco
-- recusa qualquer outro. Cadastre-se logo depois de rodar este arquivo.
-- Professores e responsáveis entram só com código gerado pelo diretor.
-- =====================================================================

-- ---------- LIMPEZA (começa do zero) ----------
-- ATENÇÃO: apaga as tabelas do app, TODOS os dados e TODAS as contas. Serve para
-- recomeçar do zero. Depois que a escola estiver usando de verdade, REMOVA
-- este bloco (até a linha "FIM DA LIMPEZA") antes de rodar de novo.

drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.marcos, public.retiradas, public.codigos, public.avisos,
                     public.entries, public.students, public.turmas, public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.excluir_usuario(uuid) cascade;
drop function if exists public.me_role() cascade;
drop function if exists public.me_turma() cascade;
drop function if exists public.student_turma(uuid) cascade;
drop function if exists public.student_resp(uuid) cascade;
delete from auth.users;
-- FIM DA LIMPEZA

-- ---------- TABELAS ----------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null,
  email       text not null default '',
  phone       text not null default '',
  role        text not null check (role in ('diretor', 'professora', 'responsavel')),
  turma_id    uuid,
  child_id    uuid,
  created_at  timestamptz not null default now()
);

create table if not exists public.turmas (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  faixa         text not null default '',
  professora_id uuid references public.profiles (id) on delete set null,
  cor           text not null default '#0B3D91',
  created_at    timestamptz not null default now()
);

create table if not exists public.students (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  age            int  not null default 3,
  turma_id       uuid references public.turmas (id) on delete set null,
  responsavel_id uuid references public.profiles (id) on delete set null,
  avatar         text not null default '🧒',
  cor            text not null default '#0B3D91',
  alergias       text not null default '',
  autorizados    jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now()
);

-- ligações que dependem de outras tabelas
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_turma_fk') then
    alter table public.profiles
      add constraint profiles_turma_fk foreign key (turma_id) references public.turmas (id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_child_fk') then
    alter table public.profiles
      add constraint profiles_child_fk foreign key (child_id) references public.students (id) on delete set null;
  end if;
end $$;

create table if not exists public.entries (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  data       date not null default current_date,
  hora       text not null default '',
  tipo       text not null default 'Brincadeira',
  texto      text not null default '',
  foto       text not null default '',
  humor      text not null default '',
  comeu      text not null default '—',
  dormiu     text not null default '—',
  created_at timestamptz not null default now()
);

create table if not exists public.avisos (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null,
  texto      text not null default '',
  data       date not null default current_date,
  para       text not null default 'todos',   -- 'todos' | id da turma | id do aluno
  created_at timestamptz not null default now()
);

create table if not exists public.codigos (
  code       text primary key,
  role       text not null check (role in ('professora', 'responsavel')),
  criado_por text not null default '',
  usado      boolean not null default false,
  usado_por  text,
  created_at timestamptz not null default now()
);

create table if not exists public.retiradas (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  por        text not null,
  hora       text not null default '',
  data       date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.marcos (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  titulo     text not null,
  campo      text not null default 'BNCC',
  data       date not null default current_date,
  texto      text not null default '',
  created_at timestamptz not null default now()
);

-- só 1 diretor em toda a escola
create unique index if not exists um_unico_diretor on public.profiles ((true)) where role = 'diretor';

create index if not exists entries_student_idx   on public.entries (student_id, data);
create index if not exists retiradas_student_idx on public.retiradas (student_id, data);
create index if not exists marcos_student_idx    on public.marcos (student_id);
create index if not exists students_turma_idx    on public.students (turma_id);
create index if not exists students_resp_idx     on public.students (responsavel_id);

-- ---------- FUNÇÕES AUXILIARES (usadas pelas regras de acesso) ----------

create or replace function public.me_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.me_turma() returns uuid
language sql stable security definer set search_path = public as
$$ select turma_id from public.profiles where id = auth.uid() $$;

create or replace function public.student_turma(sid uuid) returns uuid
language sql stable security definer set search_path = public as
$$ select turma_id from public.students where id = sid $$;

create or replace function public.student_resp(sid uuid) returns uuid
language sql stable security definer set search_path = public as
$$ select responsavel_id from public.students where id = sid $$;

-- ---------- CADASTRO POR CÓDIGO ----------
-- Quando alguém se cadastra, este gatilho confere o código, cria o perfil
-- (o papel vem do CÓDIGO, nunca do app) e, se for responsável, cria o filho.

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
declare
  meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  nm     text  := left(trim(coalesce(meta->>'name', '')), 120);
  tel    text  := left(trim(coalesce(meta->>'phone', '')), 40);
  filho  text  := left(trim(coalesce(meta->>'child_name', '')), 120);
  idade  int;
  c      public.codigos;
  cid    uuid;
begin
  begin
    idade := (meta->>'child_age')::int;
  exception when others then
    idade := 3;
  end;
  if idade is null or idade < 0 or idade > 18 then idade := 3; end if;

  if nm = '' then
    raise exception 'NOME_OBRIGATORIO';
  end if;

  -- Cadastro do diretor: sem código, e só se ainda não existir um.
  if coalesce(meta->>'want_admin', '') = 'true' then
    if exists (select 1 from public.profiles where role = 'diretor') then
      raise exception 'DIRETOR_JA_EXISTE';
    end if;
    insert into public.profiles (id, name, email, phone, role)
    values (new.id, nm, coalesce(new.email, ''), tel, 'diretor');
    return new;
  end if;

  update public.codigos
     set usado = true, usado_por = nm
   where upper(code) = upper(trim(coalesce(meta->>'code', '')))
     and not usado
  returning * into c;

  if c.code is null then
    raise exception 'CODIGO_INVALIDO';
  end if;

  insert into public.profiles (id, name, email, phone, role)
  values (new.id, nm, coalesce(new.email, ''), tel, c.role);

  if c.role = 'responsavel' and filho <> '' then
    insert into public.students (name, age, turma_id, responsavel_id, autorizados)
    values (
      filho, idade, null, new.id,
      jsonb_build_array(jsonb_build_object(
        'nome', nm,
        'relacao', 'Responsável',
        'codigo', 'RET-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0')
      ))
    )
    returning id into cid;

    update public.profiles set child_id = cid where id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Excluir uma pessoa de verdade (login + perfil). Só o diretor, e nunca a si mesmo.
create or replace function public.excluir_usuario(alvo uuid) returns void
language plpgsql security definer set search_path = public as
$$
begin
  if public.me_role() is distinct from 'diretor' then
    raise exception 'SEM_PERMISSAO';
  end if;
  if alvo = auth.uid() then
    raise exception 'NAO_PODE_EXCLUIR_VOCE_MESMO';
  end if;
  delete from auth.users where id = alvo;
end;
$$;

-- ---------- REGRAS DE ACESSO (RLS) ----------

alter table public.profiles  enable row level security;
alter table public.turmas    enable row level security;
alter table public.students  enable row level security;
alter table public.entries   enable row level security;
alter table public.avisos    enable row level security;
alter table public.codigos   enable row level security;
alter table public.retiradas enable row level security;
alter table public.marcos    enable row level security;

-- limpa regras antigas (para poder rodar de novo)
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- PERFIS: cada um vê o seu; o diretor vê e edita todos.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.me_role() = 'diretor');
create policy profiles_update_dir on public.profiles for update to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- TURMAS: todos os logados veem; só o diretor muda.
create policy turmas_select on public.turmas for select to authenticated using (true);
create policy turmas_dir on public.turmas for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- ALUNOS: diretor vê todos; professora só a sua turma; responsável só o(s) próprio(s) filho(s).
create policy students_select on public.students for select to authenticated
  using (
    public.me_role() = 'diretor'
    or responsavel_id = auth.uid()
    or (public.me_role() = 'professora' and turma_id is not null and turma_id = public.me_turma())
  );
create policy students_dir on public.students for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- REGISTROS DO DIA
create policy entries_select on public.entries for select to authenticated
  using (
    public.me_role() = 'diretor'
    or (public.me_role() = 'professora' and public.student_turma(student_id) = public.me_turma())
    or public.student_resp(student_id) = auth.uid()
  );
create policy entries_insert_prof on public.entries for insert to authenticated
  with check (public.me_role() = 'professora' and public.student_turma(student_id) = public.me_turma());
create policy entries_dir on public.entries for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- RETIRADAS
create policy retiradas_select on public.retiradas for select to authenticated
  using (
    public.me_role() = 'diretor'
    or (public.me_role() = 'professora' and public.student_turma(student_id) = public.me_turma())
    or public.student_resp(student_id) = auth.uid()
  );
create policy retiradas_insert_prof on public.retiradas for insert to authenticated
  with check (public.me_role() = 'professora' and public.student_turma(student_id) = public.me_turma());
create policy retiradas_dir on public.retiradas for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- MARCOS (BNCC)
create policy marcos_select on public.marcos for select to authenticated
  using (
    public.me_role() = 'diretor'
    or (public.me_role() = 'professora' and public.student_turma(student_id) = public.me_turma())
    or public.student_resp(student_id) = auth.uid()
  );
create policy marcos_insert_prof on public.marcos for insert to authenticated
  with check (public.me_role() = 'professora' and public.student_turma(student_id) = public.me_turma());
create policy marcos_dir on public.marcos for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- AVISOS: 'todos', da turma da professora, ou de um filho do responsável.
create policy avisos_select on public.avisos for select to authenticated
  using (
    public.me_role() = 'diretor'
    or para = 'todos'
    or (public.me_role() = 'professora' and para = public.me_turma()::text)
    or exists (select 1 from public.students s where s.responsavel_id = auth.uid() and s.id::text = para)
  );
-- a professora só cria aviso de retirada (endereçado a um aluno da turma dela)
create policy avisos_insert_prof on public.avisos for insert to authenticated
  with check (
    public.me_role() = 'professora'
    and case
          when para ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            then coalesce(public.student_turma(para::uuid) = public.me_turma(), false)
          else false
        end
  );
create policy avisos_dir on public.avisos for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- CÓDIGOS DE CONVITE: só o diretor.
create policy codigos_dir on public.codigos for all to authenticated
  using (public.me_role() = 'diretor') with check (public.me_role() = 'diretor');

-- ---------- PERMISSÕES ----------
-- Visitante sem login não acessa nada.
revoke all on all tables in schema public from anon;
revoke execute on function public.excluir_usuario(uuid) from public, anon;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.excluir_usuario(uuid) to authenticated;

-- Perfis: ninguém cria nem apaga perfil pelo app (só o cadastro por código e o
-- botão Excluir), e só estes campos podem ser alterados — nunca o papel (role).
revoke insert, delete, update on public.profiles from authenticated;
grant update (name, phone, turma_id, child_id) on public.profiles to authenticated;
