import type { Student } from './data';

export interface FalaEntendida {
  studentId?: string;
  tipo?: string;
  humor?: string;
  comeu?: string;
  dormiu?: string;
  /** Resumo pronto para mostrar ao responsável (a frase, sem o nome da criança). */
  texto: string;
  /** A frase original, como foi falada/digitada. */
  ouvido: string;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function tem(f: string, re: RegExp): number {
  const m = f.match(re);
  return m && m.index !== undefined ? m.index : -1;
}

/**
 * Entende uma fala só da professora e distribui cada parte para o campo certo.
 * Exemplo: "Miguel, almoço, comeu tudo, dormiu uma hora, feliz, brincou de massinha"
 *   → criança Miguel, momento Almoço, comeu Tudo, dormiu 1h, humor Feliz,
 *     resumo "Almoço, comeu tudo, dormiu uma hora, feliz, brincou de massinha."
 * A fala pode vir do reconhecimento de voz do aparelho ou do campo único
 * "Fale ou digite aqui" — a distribuição é a mesma.
 */
export function entenderFala(frase: string, alunos: Student[]): FalaEntendida {
  const f = norm(frase);
  const out: FalaEntendida = { texto: '', ouvido: frase.trim() };
  if (!f) return out;

  // 1. Nome da criança (primeiro nome de um aluno da turma/escola)
  for (const a of alunos) {
    const primeiro = norm(a.name.split(' ')[0]);
    if (primeiro && new RegExp(`\\b${primeiro}\\b`).test(f)) {
      out.studentId = a.id;
      break;
    }
  }

  // 2. Momento — vale o que aparece primeiro na frase
  const momentos: [RegExp, string][] = [
    [/\bchegada\b|\bchegou\b/, 'Chegada'],
    [/\blanche\b|\blanchou\b/, 'Lanche'],
    [/\balmoco\b|\balmocou\b/, 'Almoço'],
    [/\bsoneca\b|\bcochilou\b|\bcochilo\b/, 'Soneca'],
    [/\bbrincadeira\b|\bbrincou\b|\bbrincando\b/, 'Brincadeira'],
    [/\bsaida\b|\bfoi embora\b/, 'Saída'],
    [/\btroca\b|\bfralda\b|\bhigiene\b/, 'Troca / Higiene'],
    [/\batividade\b|\bpintou\b|\bdesenhou\b/, 'Atividade'],
  ];
  let melhor = -1;
  for (const [re, tipo] of momentos) {
    const i = tem(f, re);
    if (i >= 0 && (melhor < 0 || i < melhor)) {
      melhor = i;
      out.tipo = tipo;
    }
  }

  // 3. Humor — vale o que aparece primeiro na frase
  const humores: [RegExp, string][] = [
    [/\bmuito feliz\b|\bmuito contente\b/, '🤩 Muito feliz'],
    [/\bfeliz\b|\bcontente\b|\bsorrindo\b/, '😊 Feliz'],
    [/\banimado\b|\banimada\b|\bempolgado\b|\bempolgada\b/, '😋 Animado'],
    [/\bchorou\b|\bchorando\b|\bchoroso\b/, '😢 Chorou um pouco'],
    [/\bcansado\b|\bcansada\b|\bdescansado\b|\bdescansada\b|\bcom sono\b|\bsonolento\b/, '😴 Descansado'],
    [/\bcalmo\b|\bcalma\b|\btranquilo\b|\btranquila\b/, '😐 Tranquilo'],
  ];
  melhor = -1;
  for (const [re, humor] of humores) {
    const i = tem(f, re);
    if (i >= 0 && (melhor < 0 || i < melhor)) {
      melhor = i;
      out.humor = humor;
    }
  }

  // 4. Sono — "dormiu" com tempo, ou "não dormiu"
  if (/\bnao dormiu\b/.test(f)) {
    out.dormiu = '—';
  } else if (/\bdormiu\b/.test(f)) {
    if (/\buma hora e meia\b|\b1 hora e meia\b|\b1h30\b/.test(f)) out.dormiu = '1h30';
    else if (/\bduas horas\b|\b2 horas\b|\b2h\b/.test(f)) out.dormiu = '2h';
    else if (/\buma hora\b|\b1 hora\b|\b1h\b/.test(f)) out.dormiu = '1h';
    else if (/\bmeia hora\b|\b30 minutos\b|\b30 min\b/.test(f)) out.dormiu = '30 min';
    else if (/\b45 minutos\b|\b45 min\b/.test(f)) out.dormiu = '45 min';
    else if (/\b15 minutos\b|\b15 min\b/.test(f)) out.dormiu = '15 min';
  }

  // 5. Alimentação — "comeu" com quantidade, ou "não comeu"
  if (/\bnao comeu\b/.test(f)) {
    out.comeu = 'Nada';
  } else if (/\bcomeu quase tudo\b/.test(f)) {
    out.comeu = 'Quase tudo';
  } else if (/\bcomeu tudo\b/.test(f)) {
    out.comeu = 'Tudo';
  } else if (/\bcomeu pouco\b|\bcomeu pouquinho\b/.test(f)) {
    out.comeu = 'Pouco';
  } else if (/\bcomeu\b/.test(f)) {
    out.comeu = 'Tudo';
  }

  // 6. Resumo — a frase sem o nome da criança, com letra maiúscula e ponto final
  let texto = frase.trim();
  if (out.studentId) {
    const a = alunos.find((x) => x.id === out.studentId);
    if (a) {
      const primeiro = a.name.split(' ')[0];
      texto = texto.replace(new RegExp(`\\b${primeiro}\\b`, 'i'), '').replace(/^[,.;: ]+/, '').trim();
    }
  }
  if (!texto) texto = frase.trim();
  texto = texto.charAt(0).toUpperCase() + texto.slice(1);
  if (texto && !/[.!?]$/.test(texto)) texto += '.';
  out.texto = texto;
  return out;
}
