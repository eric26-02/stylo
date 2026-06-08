# Stylo — Guia de instalação e publicação

## O que vais precisar (tudo grátis)
- Conta no GitHub: github.com
- Conta no Supabase: supabase.com
- Conta no Vercel: vercel.com
- Node.js instalado no teu computador: nodejs.org

---

## PASSO 1 — Instalar o Node.js

1. Vai a https://nodejs.org
2. Descarrega a versão LTS (botão verde grande)
3. Instala normalmente como qualquer programa
4. Para confirmar que ficou instalado: abre o terminal e escreve `node --version`

---

## PASSO 2 — Criar a base de dados no Supabase

1. Vai a https://supabase.com e cria uma conta grátis
2. Clica em "New Project"
3. Dá um nome: "stylo"
4. Escolhe uma password (guarda-a!)
5. Region: Europe West (mais perto de Portugal)
6. Clica "Create new project" e espera ~2 minutos

### Criar as tabelas:
7. No menu lateral clica em "SQL Editor"
8. Clica em "New query"
9. Abre o ficheiro `supabase-schema.sql` (está na pasta do projeto)
10. Copia TODO o conteúdo e cola no editor
11. Clica "Run" (botão verde)
12. Deves ver: "Success. No rows returned"

### Criar o storage para as fotos:
13. No menu lateral clica em "Storage"
14. Clica "New bucket"
15. Nome: `stylo-images`
16. Activa "Public bucket"
17. Clica "Save"

### Copiar as chaves:
18. No menu lateral vai a "Project Settings" > "API"
19. Copia o "Project URL" (começa com https://)
20. Copia o "anon public" key (texto longo)

---

## PASSO 3 — Configurar o projeto

1. Abre a pasta `stylo` no teu computador
2. Copia o ficheiro `.env.example` e renomeia para `.env`
3. Abre o `.env` e preenche com os valores do Supabase:
   ```
   REACT_APP_SUPABASE_URL=https://xxxxx.supabase.co
   REACT_APP_SUPABASE_ANON_KEY=eyJxxxxxxxxxxxx
   ```

---

## PASSO 4 — Testar no teu computador

1. Abre o terminal dentro da pasta `stylo`
2. Escreve: `npm install` (instala as dependências, demora ~1 minuto)
3. Escreve: `npm start`
4. O browser abre automaticamente em http://localhost:3000
5. O Stylo está a funcionar localmente!

---

## PASSO 5 — Publicar online grátis com o Vercel

1. Vai a https://github.com e cria uma conta
2. Cria um novo repositório chamado "stylo" (pode ser privado)
3. Faz upload dos ficheiros do projeto para o repositório

4. Vai a https://vercel.com e cria conta (usa o GitHub para entrar)
5. Clica "New Project"
6. Importa o repositório "stylo" do GitHub
7. IMPORTANTE — antes de publicar, em "Environment Variables" adiciona:
   - `REACT_APP_SUPABASE_URL` → o teu URL do Supabase
   - `REACT_APP_SUPABASE_ANON_KEY` → a tua chave do Supabase
8. Clica "Deploy"
9. Em 2-3 minutos o teu site está online com um endereço .vercel.app grátis!

---

## Domínio personalizado (opcional)

Se quiseres um domínio tipo `stylo.pt`:
- Regista em registos.pt ou gandi.net (~10€/ano)
- No Vercel vai a "Domains" e adiciona o teu domínio
- Segue as instruções para apontar o DNS

---

## Problemas comuns

**"npm não é reconhecido"** → Node.js não foi instalado corretamente, reinstala

**"erro de autenticação"** → Confirma que as chaves no .env estão corretas sem espaços

**As fotos não carregam** → Confirma que criaste o bucket "stylo-images" como público

**Não recebo o email de confirmação** → Vai ao Supabase > Authentication > Email Templates e confirma as configurações

---

Qualquer problema, fala com o Claude e descreve o erro que aparece!
