import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Cliente do Supabase. A chave "anon" é pública de propósito: quem protege os
 * dados são as regras de acesso (RLS) do banco. Nunca coloque a service_role aqui.
 * Sem as duas variáveis, o app mostra um aviso em vez de abrir.
 */
export const supabase = url && key ? createClient(url, key) : null;
