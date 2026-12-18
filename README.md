# CECRI KIDS — Meu Dia na Cecri

App de celular da escola infantil CECRI (Divinópolis - MG): a professora registra o dia da criança
(por voz e foto), o responsável acompanha ao vivo, e a diretora administra turmas, alunos e códigos de convite.

React 18 + Vite + Tailwind + TypeScript. Dados, login e regras de acesso no **Supabase**.

## Colocar no ar

1. **Supabase → SQL Editor:** rode `supabase/schema.sql` (cria tabelas, login por código e regras de acesso).
2. **Supabase → Authentication → Providers → Email:** desligue *Confirm email*.
3. **Cloudflare (Workers & Pages → conectar ao GitHub):**
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy` (usa o `wrangler.jsonc`)
   - Variáveis de **build** (Settings → Build → Variables and secrets):
     `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (a chave *anon/publishable*; **nunca** a `service_role`).
4. **Supabase → Authentication → URL Configuration:** coloque o endereço do site em *Site URL* e em *Redirect URLs*
   (sem isso o “Esqueci minha senha” não volta para o app).
5. Abra o site → **Ainda não tenho cadastro → Diretor** e use o código inicial do `schema.sql`
   (vale uma vez; troque-o antes de ir para produção).

## Como funciona o acesso

- Ninguém se cadastra sem **código de convite** (a diretora gera em *Gerar código*; cada código vale uma vez).
- O perfil (diretor, professora, responsável) vem do código — nunca do app.
- Regras no banco (RLS): a diretora vê tudo; a professora só a própria turma; o responsável só o próprio filho.

## Rodar no computador

```
npm install
cp .env.example .env   # preencha as duas variáveis
npm run dev
```
