
# Correção V1 — "Preparando sua família..."

Foram corrigidos dois problemas de bootstrap do Firestore:

1. O primeiro usuário não conseguia criar seu documento em `/members/{uid}` porque a regra exigia que ele já fosse membro.
2. A leitura de `/invites/{email}` podia ser negada quando o convite ainda não existia.

## O que fazer

1. Substitua o projeto do GitHub pelos arquivos deste pacote (ou pelo menos `firestore.rules`, `hooks/useHousehold.ts` e `app/page.tsx`).
2. No Firebase Console > Firestore > Regras, copie e publique o novo `firestore.rules`.
3. Faça commit/push no GitHub.
4. Aguarde a Vercel gerar um novo deployment.
5. Saia e entre novamente no NexFin ou atualize a página.

No primeiro login o sistema deve criar:
- `/households/home_UID`
- `/households/home_UID/members/UID`
- `/users/UID`

Se houver outro erro, agora ele será mostrado na tela e também no Console.
