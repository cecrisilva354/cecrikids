import { supabase } from './supabase';
import { emptyDB } from './data';
import type { DB, User, Student, Turma, DayEntry, Aviso, Codigo, Retirada, Marco, Role } from './data';

type Row = Record<string, unknown>;

const s = (v: unknown): string => (v == null ? '' : String(v));
const nul = (v?: string): string | null => (v ? v : null);
/** '2026-12-17' -> '17/12/2026' */
const br = (v: unknown): string => {
  const [y, m, d] = s(v).slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '';
};
/** '17/12/2026' -> '2026-12-17' */
const iso = (v: string): string => {
  const [d, m, y] = v.split('/');
  return y && m && d ? `${y}-${m}-${d}` : v;
};

// ---------- Tradução entre o app (camelCase, datas dd/mm/aaaa) e o banco ----------

interface Spec<T> {
  table: string;
  pk: keyof T & string;
  pkCol: string;
  from: (r: Row) => T;
  /** Linha completa, para inserir. */
  to: (x: T) => Row;
  /** Só os campos que podem mudar numa edição (padrão: a linha toda). */
  patch?: (x: T) => Row;
  /** Esta tabela não aceita inserção pelo app (perfis nascem no cadastro). */
  noInsert?: boolean;
  /** Apagar usa a função excluir_usuario do banco. */
  deleteViaRpc?: boolean;
}

const users: Spec<User> = {
  table: 'profiles', pk: 'id', pkCol: 'id', noInsert: true, deleteViaRpc: true,
  from: (r) => ({ id: s(r.id), name: s(r.name), email: s(r.email), phone: s(r.phone), role: s(r.role) as Role, turmaId: s(r.turma_id) || undefined, childId: s(r.child_id) || undefined }),
  to: (x) => ({ id: x.id, name: x.name, phone: x.phone || '', turma_id: nul(x.turmaId), child_id: nul(x.childId) }),
  patch: (x) => ({ name: x.name, phone: x.phone || '', turma_id: nul(x.turmaId), child_id: nul(x.childId) }),
};

const turmas: Spec<Turma> = {
  table: 'turmas', pk: 'id', pkCol: 'id',
  from: (r) => ({ id: s(r.id), name: s(r.name), faixa: s(r.faixa), professoraId: s(r.professora_id), cor: s(r.cor) || '#0B3D91' }),
  to: (x) => ({ id: x.id, name: x.name, faixa: x.faixa || '', professora_id: nul(x.professoraId), cor: x.cor || '#0B3D91' }),
};

const students: Spec<Student> = {
  table: 'students', pk: 'id', pkCol: 'id',
  from: (r) => ({ id: s(r.id), name: s(r.name), age: Number(r.age) || 0, turmaId: s(r.turma_id), responsavelId: s(r.responsavel_id), avatar: s(r.avatar) || '🧒', cor: s(r.cor) || '#0B3D91', alergias: s(r.alergias), autorizados: Array.isArray(r.autorizados) ? (r.autorizados as Student['autorizados']) : [] }),
  to: (x) => ({ id: x.id, name: x.name, age: x.age || 0, turma_id: nul(x.turmaId), responsavel_id: nul(x.responsavelId), avatar: x.avatar || '🧒', cor: x.cor || '#0B3D91', alergias: x.alergias || '', autorizados: x.autorizados || [] }),
};

const entries: Spec<DayEntry> = {
  table: 'entries', pk: 'id', pkCol: 'id',
  from: (r) => ({ id: s(r.id), studentId: s(r.student_id), data: br(r.data), hora: s(r.hora), tipo: s(r.tipo), texto: s(r.texto), foto: s(r.foto), humor: s(r.humor), comeu: s(r.comeu) || '—', dormiu: s(r.dormiu) || '—' }),
  to: (x) => ({ id: x.id, student_id: x.studentId, data: iso(x.data), hora: x.hora, tipo: x.tipo, texto: x.texto, foto: x.foto || '', humor: x.humor, comeu: x.comeu, dormiu: x.dormiu }),
};

const avisos: Spec<Aviso> = {
  table: 'avisos', pk: 'id', pkCol: 'id',
  from: (r) => ({ id: s(r.id), titulo: s(r.titulo), texto: s(r.texto), data: br(r.data), para: s(r.para) || 'todos' }),
  to: (x) => ({ id: x.id, titulo: x.titulo, texto: x.texto, data: iso(x.data), para: x.para }),
};

const codigos: Spec<Codigo> = {
  table: 'codigos', pk: 'code', pkCol: 'code',
  from: (r) => ({ code: s(r.code), role: s(r.role) as Role, criadoPor: s(r.criado_por), usado: !!r.usado, usadoPor: s(r.usado_por) || undefined }),
  to: (x) => ({ code: x.code, role: x.role, criado_por: x.criadoPor }),
  patch: () => ({}),
};

const retiradas: Spec<Retirada> = {
  table: 'retiradas', pk: 'id', pkCol: 'id',
  from: (r) => ({ id: s(r.id), studentId: s(r.student_id), por: s(r.por), hora: s(r.hora), data: br(r.data) }),
  to: (x) => ({ id: x.id, student_id: x.studentId, por: x.por, hora: x.hora, data: iso(x.data) }),
};

const marcos: Spec<Marco> = {
  table: 'marcos', pk: 'id', pkCol: 'id',
  from: (r) => ({ id: s(r.id), studentId: s(r.student_id), titulo: s(r.titulo), campo: s(r.campo), data: br(r.data), texto: s(r.texto) }),
  to: (x) => ({ id: x.id, student_id: x.studentId, titulo: x.titulo, campo: x.campo, data: iso(x.data), texto: x.texto }),
};

// ---------- Leitura ----------

const LIMITE = 200; // registros mais recentes de cada lista com fotos/textos

/** Lê tudo o que a pessoa logada pode ver (o banco já filtra pelas regras de acesso). */
export async function loadAll(): Promise<DB> {
  const sb = supabase;
  if (!sb) throw new Error('App ainda não ligado ao banco');
  const q = (t: string, asc: boolean, limit?: number) => {
    const base = sb.from(t).select('*').order('created_at', { ascending: asc });
    return limit ? base.limit(limit) : base;
  };
  const [p, t, st, e, a, c, r, m] = await Promise.all([
    q('profiles', true), q('turmas', true), q('students', true),
    q('entries', false, LIMITE), q('avisos', false, LIMITE), q('codigos', false),
    q('retiradas', false, LIMITE), q('marcos', false, LIMITE),
  ]);
  for (const x of [p, t, st, e, a, c, r, m]) if (x.error) throw new Error(x.error.message);
  const rows = (x: { data: unknown }) => (Array.isArray(x.data) ? (x.data as Row[]) : []);
  const db = emptyDB();
  db.users = rows(p).map(users.from);
  db.turmas = rows(t).map(turmas.from);
  db.students = rows(st).map(students.from);
  db.entries = rows(e).map(entries.from).reverse(); // do mais antigo ao mais novo
  db.avisos = rows(a).map(avisos.from);              // do mais novo ao mais antigo
  db.codigos = rows(c).map(codigos.from);
  db.retiradas = rows(r).map(retiradas.from);
  db.marcos = rows(m).map(marcos.from);
  return db;
}

// ---------- Gravação (compara o antes e o depois e manda só a diferença) ----------

interface Plan {
  table: string;
  pkCol: string;
  inserts: Row[];
  updates: { id: string; row: Row }[];
  deletes: string[];
  viaRpc: boolean;
}

function plan<T>(spec: Spec<T>, prev: T[], next: T[]): Plan {
  const id = (x: T) => String(x[spec.pk]);
  const antes = new Map(prev.map((x) => [id(x), JSON.stringify(spec.to(x))]));
  const depois = new Set(next.map(id));
  const p: Plan = { table: spec.table, pkCol: spec.pkCol, inserts: [], updates: [], deletes: [], viaRpc: !!spec.deleteViaRpc };
  for (const x of next) {
    const before = antes.get(id(x));
    if (before === undefined) { if (!spec.noInsert) p.inserts.push(spec.to(x)); }
    else if (before !== JSON.stringify(spec.to(x))) p.updates.push({ id: id(x), row: (spec.patch || spec.to)(x) });
  }
  for (const x of prev) if (!depois.has(id(x))) p.deletes.push(id(x));
  return p;
}

function friendly(msg: string): string {
  if (/row-level security|permission denied|SEM_PERMISSAO/i.test(msg)) return 'Você não tem permissão para fazer isso.';
  if (/NAO_PODE_EXCLUIR/i.test(msg)) return 'Você não pode excluir a si mesmo.';
  if (/Failed to fetch|NetworkError|fetch/i.test(msg)) return 'Sem internet. Tente de novo.';
  return msg;
}

/** Grava no Supabase o que mudou entre `prev` e `next`. Devolve uma mensagem de erro ou null. */
export async function syncDB(prev: DB, next: DB): Promise<string | null> {
  const sb = supabase;
  if (!sb) return 'App ainda não ligado ao banco';
  // Ordem importa: quem é referenciado entra primeiro; na exclusão, o contrário.
  const plans = [
    plan(turmas, prev.turmas, next.turmas),
    plan(users, prev.users, next.users),
    plan(students, prev.students, next.students),
    plan(entries, prev.entries, next.entries),
    plan(avisos, prev.avisos, next.avisos),
    plan(codigos, prev.codigos, next.codigos),
    plan(retiradas, prev.retiradas, next.retiradas),
    plan(marcos, prev.marcos, next.marcos),
  ];
  const erros: string[] = [];
  const falhou = (e: { message: string } | null) => { if (e) erros.push(friendly(e.message)); };

  for (const p of plans) {
    if (p.inserts.length) falhou((await sb.from(p.table).insert(p.inserts)).error);
    for (const u of p.updates) {
      if (Object.keys(u.row).length) falhou((await sb.from(p.table).update(u.row).eq(p.pkCol, u.id)).error);
    }
  }
  for (const p of [...plans].reverse()) {
    if (!p.deletes.length) continue;
    if (p.viaRpc) { for (const alvo of p.deletes) falhou((await sb.rpc('excluir_usuario', { alvo })).error); }
    else falhou((await sb.from(p.table).delete().in(p.pkCol, p.deletes)).error);
  }
  return erros[0] || null;
}
