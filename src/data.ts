export type Role = 'diretor' | 'professora' | 'responsavel';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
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
  seeded: boolean;
}

export const KEY = 'cecri_kids_v1';
export const HOJE = '17/12/2026';

export function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function gerarCodigo(role: Role): string {
  const p = role === 'diretor' ? 'DIR' : role === 'professora' ? 'PROF' : 'RESP';
  return `CECRI-${p}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function emptyDB(): DB {
  return { users: [], students: [], turmas: [], entries: [], avisos: [], codigos: [], retiradas: [], marcos: [], seeded: false };
}

export function seedDB(): DB {
  const turmas: Turma[] = [
    { id: 't1', name: 'Berçário', faixa: '0 a 1 ano', professoraId: 'u-prof2', cor: '#7C3AED' },
    { id: 't2', name: 'Maternal I', faixa: '2 anos', professoraId: 'u-prof2', cor: '#0891B2' },
    { id: 't3', name: 'Maternal II', faixa: '3 anos', professoraId: 'u-prof1', cor: '#E30613' },
    { id: 't4', name: 'Jardim I', faixa: '4 anos', professoraId: 'u-prof1', cor: '#0B3D91' },
    { id: 't5', name: 'Jardim II', faixa: '5 anos', professoraId: 'u-prof1', cor: '#15803D' },
  ];
  const users: User[] = [
    { id: 'u-dir', name: 'Patrícia Almeida', email: 'diretora@cecri.com.br', password: '123456', role: 'diretor', phone: '(37) 99999-0001' },
    { id: 'u-prof1', name: 'Ana Souza', email: 'ana@cecri.com.br', password: '123456', role: 'professora', turmaId: 't3', phone: '(37) 99999-0002' },
    { id: 'u-prof2', name: 'Beatriz Lima', email: 'bia@cecri.com.br', password: '123456', role: 'professora', turmaId: 't2', phone: '(37) 99999-0003' },
    { id: 'u-resp1', name: 'Carlos Mendes', email: 'pai.miguel@exemplo.com', password: '123456', role: 'responsavel', childId: 'a1', phone: '(37) 99999-0011' },
    { id: 'u-resp2', name: 'Fernanda Rocha', email: 'mae.helena@exemplo.com', password: '123456', role: 'responsavel', childId: 'a2', phone: '(37) 99999-0012' },
    { id: 'u-resp3', name: 'Juliana Castro', email: 'mae.theo@exemplo.com', password: '123456', role: 'responsavel', childId: 'a3', phone: '(37) 99999-0013' },
  ];
  const students: Student[] = [
    { id: 'a1', name: 'Miguel Mendes', age: 3, turmaId: 't3', responsavelId: 'u-resp1', avatar: '🧒', cor: '#0B3D91', alergias: 'Nenhuma', autorizados: [{ nome: 'Carlos Mendes', relacao: 'Pai', codigo: 'RET-4821' }, { nome: 'Avó Lúcia', relacao: 'Avó', codigo: 'RET-7390' }] },
    { id: 'a2', name: 'Helena Rocha', age: 4, turmaId: 't4', responsavelId: 'u-resp2', avatar: '👧', cor: '#E30613', alergias: 'Leite — sem lactose', autorizados: [{ nome: 'Fernanda Rocha', relacao: 'Mãe', codigo: 'RET-5510' }, { nome: 'Tio Rafael', relacao: 'Tio', codigo: 'RET-9024' }] },
    { id: 'a3', name: 'Theo Castro', age: 2, turmaId: 't2', responsavelId: 'u-resp3', avatar: '👦', cor: '#0891B2', alergias: 'Amendoim', autorizados: [{ nome: 'Juliana Castro', relacao: 'Mãe', codigo: 'RET-3188' }] },
    { id: 'a4', name: 'Alice Santos', age: 5, turmaId: 't5', responsavelId: 'u-resp1', avatar: '👧🏽', cor: '#15803D', alergias: 'Nenhuma', autorizados: [{ nome: 'Carlos Mendes', relacao: 'Pai', codigo: 'RET-6642' }] },
  ];
  return {
    users, students, turmas, seeded: true,
    entries: [
      { id: 'e1', studentId: 'a1', data: HOJE, hora: '08:05', tipo: 'Chegada', texto: 'Miguel chegou sorrindo e foi direto brincar com os carrinhos.', foto: '', humor: '😊 Feliz', comeu: '—', dormiu: '—' },
      { id: 'e2', studentId: 'a1', data: HOJE, hora: '09:30', tipo: 'Lanche', texto: 'Comeu fruta e pão com requeijão. Pediu mais banana.', foto: '', humor: '😊 Feliz', comeu: 'Tudo', dormiu: '—' },
      { id: 'e3', studentId: 'a1', data: HOJE, hora: '11:30', tipo: 'Almoço', texto: 'Almoçou arroz, feijão, frango e legumes. Comeu quase tudo.', foto: '', humor: '😋 Animado', comeu: 'Quase tudo', dormiu: '—' },
      { id: 'e4', studentId: 'a1', data: HOJE, hora: '13:00', tipo: 'Soneca', texto: 'Dormiu 1 hora e acordou tranquilo, pedindo água.', foto: '', humor: '😴 Descansado', comeu: '—', dormiu: '1h' },
      { id: 'e5', studentId: 'a1', data: HOJE, hora: '15:00', tipo: 'Brincadeira', texto: 'Brincou de massinha com os amigos e fez um carrinho.', foto: '', humor: '🤩 Muito feliz', comeu: '—', dormiu: '—' },
      { id: 'e6', studentId: 'a2', data: HOJE, hora: '08:10', tipo: 'Chegada', texto: 'Helena chegou e mostrou o desenho que fez em casa.', foto: '', humor: '😊 Feliz', comeu: '—', dormiu: '—' },
      { id: 'e7', studentId: 'a2', data: HOJE, hora: '11:30', tipo: 'Almoço', texto: 'Almoçou tudo. Sem lactose, como combinado.', foto: '', humor: '😊 Feliz', comeu: 'Tudo', dormiu: '—' },
    ],
    avisos: [
      { id: 'av1', titulo: 'Festa de fim de ano', texto: 'Dia 19/12, às 16h, apresentação das turmas no pátio. Tragam a família!', data: HOJE, para: 'todos' },
      { id: 'av2', titulo: 'Feriado', texto: 'Não haverá aula no dia 24/12. Voltamos dia 05/01.', data: HOJE, para: 'todos' },
    ],
    codigos: [
      { code: 'CECRI-PROF-2026', role: 'professora', criadoPor: 'Patrícia Almeida', usado: false },
      { code: 'CECRI-RESP-2026', role: 'responsavel', criadoPor: 'Patrícia Almeida', usado: false },
    ],
    retiradas: [
      { id: 'r1', studentId: 'a2', por: 'Fernanda Rocha (Mãe)', hora: '17:32', data: '16/12/2026' },
    ],
    marcos: [
      { id: 'm1', studentId: 'a1', titulo: 'Falou frase completa', campo: 'Linguagem (BNCC)', data: '10/12/2026', texto: 'Miguel falou "quero brincar de carrinho" sozinho, com frase completa.' },
      { id: 'm2', studentId: 'a1', titulo: 'Segurou o lápis sozinho', campo: 'Coordenação motora (BNCC)', data: '05/12/2026', texto: 'Segurou o lápis com a pinça e desenhou um círculo.' },
      { id: 'm3', studentId: 'a2', titulo: 'Contou até 10', campo: 'Matemática (BNCC)', data: '12/12/2026', texto: 'Helena contou até 10 brincando com os bloquinhos.' },
      { id: 'm4', studentId: 'a3', titulo: 'Dividiu o brinquedo', campo: 'Convívio social (BNCC)', data: '15/12/2026', texto: 'Theo dividiu o carrinho com o amigo sem chorar.' },
    ],
  };
}

export function loadDB(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch { /* ignore */ }
  return emptyDB();
}

export function saveDB(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

export const ROLE_LABEL: Record<Role, string> = {
  diretor: 'Diretor',
  professora: 'Professor',
  responsavel: 'Responsável',
};

export const TIPOS_DIA = ['Chegada', 'Lanche', 'Almoço', 'Soneca', 'Brincadeira', 'Saída', 'Troca / Higiene', 'Atividade'];
export const HUMORES = ['😊 Feliz', '🤩 Muito feliz', '😋 Animado', '😴 Descansado', '😐 Tranquilo', '😢 Chorou um pouco'];
