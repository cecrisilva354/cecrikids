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
5. Abra o site → **Cadastre → Diretor** e cadastre-se (não precisa de código). Só pode existir **1 diretor**:
   o primeiro cadastro vira o diretor e o banco recusa qualquer outro. Faça isso logo depois de rodar o `schema.sql`.

## Como funciona o acesso

- Professores e responsáveis só se cadastram com **código de convite** (o diretor gera em *Gerar código*; cada código vale uma vez). O diretor é único e não usa código.
- O perfil (professora ou responsável) vem do código — nunca do app.
- Regras no banco (RLS): a diretora vê tudo; a professora só a própria turma; o responsável só o próprio filho.

## Rodar no computador

```
npm install
# crie um arquivo .env com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```
