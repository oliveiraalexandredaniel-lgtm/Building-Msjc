# Building-Msjc

Pedidos, orçamentos e produção da marcenaria. Next.js (App Router) + TypeScript + Tailwind 4 + Supabase. PWA instalável.

## Estrutura
```
supabase/schema.sql     tabela, trigger, RLS, bucket projetos-pdf, Realtime
src/app/                layout, página única, manifest (PWA)
src/components/         Login, Cabecalho, CartaoPedido, ModalPedido, SecaoPdf, SecaoFinanceira, FichaImpressao
src/hooks/              usePedidos (tempo real + optimistic UI), useSessao, useHoje
src/lib/                urgencia, filtros, datas, dinheiro, formulario, supabase
public/                 sw.js, offline.html, icons/
testes/                 regras de negócio (npm test)
```

## 1) Supabase
1. Crie um projeto em supabase.com.
2. **SQL Editor** → cole todo o `supabase/schema.sql` → Run. (Pode rodar de novo sem perder dados.)
3. **Authentication → Users → Add user**: crie os 5 usuários (e-mail + senha, marque "Auto Confirm"). Em **Authentication → Sign In / Providers → Email**, desative "Allow new users to sign up" para ninguém de fora criar conta.
4. Em **Project Settings → API Keys**, copie a URL do projeto e a chave **Publishable** (`sb_publishable_...`). Se o seu projeto só tiver a chave antiga `anon`, ela também funciona (o Supabase vai descontinuá-la até o fim de 2026). Nunca use a `secret`/`service_role`.

## 2) Rodar local
```
cp .env.example .env.local   # preencha as duas variáveis
npm install
npm run dev
```

## 3) Deploy na Vercel
1. Suba a pasta para um repositório no GitHub.
2. vercel.com → **Add New → Project** → importe o repositório (Next.js é detectado sozinho).
3. Em **Environment Variables** adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (com a chave publishable) → Deploy.
4. No Supabase: **Authentication → URL Configuration** → coloque a URL da Vercel em *Site URL*.
5. No celular, abra o site e use "Adicionar à tela inicial" para instalar.

## Notas
- Ninguém apaga pedidos pelo app (só ler, criar e editar). O e-mail em "Editado por" vem do login, no banco, e não pode ser falsificado.
- PDF: bucket privado, máx. 10 MB (validado no app e no bucket); links temporários de 1 h.
- Se duas pessoas editam o mesmo campo, o app avisa e deixa escolher a versão.
# Building-Msjc
