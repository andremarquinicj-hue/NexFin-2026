# Firebase já conectado

Este pacote já está configurado para o projeto Firebase:

- Project ID: `nexfin-2ff93`
- Auth Domain: `nexfin-2ff93.firebaseapp.com`

O arquivo `.env.local` já está preenchido para teste local.
Ele está protegido pelo `.gitignore` e NÃO deve ser commitado no GitHub.

Para a Vercel, copie os valores de `VERCEL-ENV.txt` para:
Project > Settings > Environment Variables.

---

# NexFin Casal — versão completa

Sistema financeiro compartilhado para casal CLT, usando **Next.js + Firebase**.

## Módulos incluídos

- Dashboard executivo
- Login/cadastro com e-mail e senha
- Login com Google
- Recuperação de senha
- Gerenciamento do casal por convite
- Bancos e saldos
- PIX / transferências entre contas
- Cartões de crédito
- Parcelamentos
- Salários
- Receitas extras e despesas
- Contas recorrentes
- Metas financeiras
- Reserva de emergência
- Calendário financeiro
- Orçamento mensal planejado x realizado
- Relatório mensal com impressão/salvamento em PDF
- Exportação CSV
- Notificações financeiras dentro do sistema
- Firestore em tempo real
- Layout responsivo para celular e computador
- Manifesto PWA básico

## 1. Criar o projeto Firebase

No Firebase Console:
1. Crie um projeto.
2. Adicione um aplicativo Web.
3. Em Authentication > Sign-in method, habilite:
   - Email/Password
   - Google (opcional, se quiser o botão Google)
4. Crie um Firestore Database.
5. Copie o arquivo `.env.example` para `.env.local`.
6. Preencha as credenciais do seu `firebaseConfig`.

## 2. Publicar as regras do Firestore

Instale o Firebase CLI e faça login:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules
```

Também é possível copiar o conteúdo de `firestore.rules` e publicar manualmente pelo Console.

## 3. Rodar local

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`.

## 4. Subir no GitHub

Crie um repositório vazio e envie todo o conteúdo desta pasta.
NÃO envie `.env.local`.

## 5. Vercel

1. Importe o repositório do GitHub.
2. Em Settings > Environment Variables, cadastre:
   - NEXT_PUBLIC_FIREBASE_API_KEY
   - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
   - NEXT_PUBLIC_FIREBASE_PROJECT_ID
   - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
   - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
   - NEXT_PUBLIC_FIREBASE_APP_ID
3. Faça Deploy.

## Como funciona o casal

O primeiro usuário cria automaticamente uma família no Firestore.

Em **Gerenciar casal**, o administrador informa o e-mail da segunda pessoa.
A segunda pessoa cria ou entra no NexFin usando EXATAMENTE esse e-mail.
O sistema identifica o convite e adiciona o usuário à mesma família.

Cada usuário possui login individual, mas ambos visualizam os mesmos dados.

## Relatórios PDF

Na tela Relatórios, clique em **Gerar / salvar PDF**. O navegador abre o diálogo de impressão com o layout específico do relatório. Selecione **Salvar como PDF**.

## Observação importante

As notificações desta versão são internas ao NexFin (vencimentos, fechamento de cartão, salário e metas). Push notification no celular exige configuração adicional de Firebase Cloud Messaging e, para automações em segundo plano, normalmente Cloud Functions/Cloud Scheduler.
