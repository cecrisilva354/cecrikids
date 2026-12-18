export type Role = 'diretor' | 'professora' | 'responsavel';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  turmaId?: string;
  childId?: string;
  phone?: string;
}

export interface Student {
  id: string;
  name: string;
  age: number;
  turmaId: string;
  responsavelId: string;
  avatar: string;
  cor: string;
  alergias: string;
  autorizados: { nome: string; relacao: string; codigo: string }[];
}

export interface Turma {
  id: string;
  name: string;
  faixa: string;
  professoraId: string;
  cor: string;
}

export interface DayEntry {
  id: string;
  studentId: string;
  data: string;
  hora: string;
  tipo: string;
  texto: string;
  foto?: string;
  humor: string;
  comeu: string;
  dormiu: string;
}

export interface Aviso {
  id: string;
  titulo: string;
  texto: string;
  data: string;
  para: string; // 'todos' | turmaId | studentId
}

export interface Codigo {
  code: string;
  role: Role;
  criadoPor: string;
  usado: boolean;
  usadoPor?: string;
}

export interface Retirada {
  id: string;
  studentId: string;
  por: string;
  hora: string;
  data: string;
}

export interface Marco {
  id: string;
  studentId: string;
  titulo: string;
  campo: string;
  data: string;
  texto: string;
}

export interface DB {
  users: User[];
  students: Student[];
  turmas: Turma[];
  entries: DayEntry[];
  avisos: Aviso[];
  codigos: Codigo[];
  retiradas: Retirada[];
  marcos: Marco[];
}

/** Data de hoje no formato dd/mm/aaaa (calculada na hora, no fuso do aparelho). */
export function hoje(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

/** Hora atual no formato hh:mm. */
export function agora(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Id novo (o banco usa uuid). */
export function uid(): string {
  return crypto.randomUUID();
}

/** Código de convite longo e aleatório, sem letras/números que se confundem. */
export function gerarCodigo(role: Role): string {
  const p = role === 'diretor' ? 'DIR' : role === 'professora' ? 'PROF' : 'RESP';
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let s = '';
  bytes.forEach((b) => { s += alfabeto[b % alfabeto.length]; });
  return `CECRI-${p}-${s}`;
}

export function emptyDB(): DB {
  return { users: [], students: [], turmas: [], entries: [], avisos: [], codigos: [], retiradas: [], marcos: [] };
}

export const ROLE_LABEL: Record<Role, string> = {
  diretor: 'Diretor',
  professora: 'Professor',
  responsavel: 'Responsável',
};

export const TIPOS_DIA = ['Chegada', 'Lanche', 'Almoço', 'Soneca', 'Brincadeira', 'Saída', 'Troca / Higiene', 'Atividade'];
export const HUMORES = ['😊 Feliz', '🤩 Muito feliz', '😋 Animado', '😴 Descansado', '😐 Tranquilo', '😢 Chorou um pouco'];
