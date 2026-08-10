# NexFin Casal V2 — Regras + Dashboard Profissional

## O que mudou

### Firestore
- O casal continua isolado por `household`.
- Os dois membros da família podem:
  - visualizar dados;
  - criar dados;
  - editar dados;
  - excluir dados financeiros.
- Outro usuário que não pertença à família não consegue acessar os módulos financeiros.
- O primeiro usuário consegue criar a própria família.
- A segunda pessoa entra pelo convite usando o mesmo e-mail cadastrado.
- Exclusão total do household continua restrita ao owner.

### Dashboard
Novo painel executivo com:
- patrimônio disponível;
- renda prevista;
- gastos lançados;
- compromissos futuros;
- faturas estimadas;
- projeção de saldo;
- taxa de economia;
- fluxo financeiro;
- metas;
- gastos por categoria;
- próximos vencimentos;
- últimos lançamentos;
- contas bancárias.

## Passos para atualizar

1. Suba todos os arquivos deste pacote no repositório GitHub.
2. No Firebase Console > Firestore > Regras, substitua pelas regras do arquivo `firestore.rules`.
3. Clique em Publicar.
4. Aguarde o deploy automático da Vercel.
5. Atualize o NexFin.

IMPORTANTE:
Não mantenha a regra temporária `allow read, write: if request.auth != null;`.
Use a regra deste pacote.
