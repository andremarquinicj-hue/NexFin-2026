"use client";
import { FormEvent, useState } from "react";
import { addDoc, collection, serverTimestamp, updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { today, monthKey } from "@/lib/utils";
import { Account, Card } from "@/types";

const owners = ["Casal","Pessoa 1","Pessoa 2"];
export function CreateForm({kind,hid,accounts=[],cards=[],onDone}:{kind:string;hid:string;accounts?:Account[];cards?:Card[];onDone:()=>void}) {
  const [f,setF] = useState<any>({date:today(),owner:"Casal",type:"expense",category:"Casa",active:true,month:monthKey(),dueDay:10,payday:5,closingDay:10,currentInstallment:1,installments:2});
  const set=(k:string,v:any)=>setF((x:any)=>({...x,[k]:v}));
  async function save(e:FormEvent) {
    e.preventDefault();
    const c=(name:string)=>collection(db,"households",hid,name);
    if(kind==="transaction") await addDoc(c("transactions"),{description:f.description,amount:+f.amount,type:f.type,category:f.category,date:f.date,owner:f.owner,accountId:f.accountId||"",cardId:f.cardId||"",status:"paid",notes:f.notes||"",createdAt:serverTimestamp()});
    if(kind==="account") await addDoc(c("accounts"),{name:f.name,bank:f.bank,balance:+f.balance,type:f.accountType||"checking",createdAt:serverTimestamp()});
    if(kind==="card") await addDoc(c("cards"),{name:f.name,bank:f.bank,limit:+f.limit,closingDay:+f.closingDay,dueDay:+f.dueDay,createdAt:serverTimestamp()});
    if(kind==="salary") await addDoc(c("salaries"),{name:f.name,owner:f.owner,amount:+f.amount,payday:+f.payday,active:true,createdAt:serverTimestamp()});
    if(kind==="recurring") await addDoc(c("recurringBills"),{description:f.description,amount:+f.amount,category:f.category,dueDay:+f.dueDay,owner:f.owner,active:true,createdAt:serverTimestamp()});
    if(kind==="installment") await addDoc(c("installments"),{description:f.description,totalAmount:+f.totalAmount,installments:+f.installments,currentInstallment:+f.currentInstallment,monthlyAmount:+f.totalAmount/+f.installments,firstDueDate:f.date,cardId:f.cardId||"",owner:f.owner,active:true,createdAt:serverTimestamp()});
    if(kind==="goal") await addDoc(c("goals"),{name:f.name,target:+f.target,saved:+(f.saved||0),deadline:f.deadline||"",type:f.goalType||"goal",createdAt:serverTimestamp()});
    if(kind==="budget") await addDoc(c("budgets"),{month:f.month,category:f.category,planned:+f.planned,createdAt:serverTimestamp()});
    if(kind==="transfer") {
      const amount=+f.amount;
      const from=accounts.find(a=>a.id===f.fromAccountId), to=accounts.find(a=>a.id===f.toAccountId);
      if(!from || !to || from.id===to.id) return;
      await addDoc(c("transfers"),{fromAccountId:from.id,toAccountId:to.id,amount,date:f.date,description:f.description||"Transferência",createdAt:serverTimestamp()});
      await updateDoc(doc(db,"households",hid,"accounts",from.id),{balance:+from.balance-amount});
      await updateDoc(doc(db,"households",hid,"accounts",to.id),{balance:+to.balance+amount});
    }
    onDone();
  }
  const input=(label:string,key:string,type="text",req=true)=><label>{label}<input type={type} value={f[key]??""} onChange={e=>set(key,e.target.value)} required={req}/></label>;
  const owner=<label>Responsável<select value={f.owner} onChange={e=>set("owner",e.target.value)}>{owners.map(x=><option key={x}>{x}</option>)}</select></label>;
  const category=<label>Categoria<select value={f.category} onChange={e=>set("category",e.target.value)}>{["Casa","Mercado","Transporte","Saúde","Lazer","Educação","Assinaturas","Cartão","Salário","Outros"].map(x=><option key={x}>{x}</option>)}</select></label>;

  return <form onSubmit={save} className="form-grid">
    {kind==="transaction" && <>{input("Descrição","description")}{input("Valor","amount","number")}<label>Tipo<select value={f.type} onChange={e=>set("type",e.target.value)}><option value="expense">Despesa</option><option value="income">Receita extra</option></select></label>{category}{owner}{input("Data","date","date")}<label>Conta<select value={f.accountId||""} onChange={e=>set("accountId",e.target.value)}><option value="">Não vincular</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.bank} — {a.name}</option>)}</select></label><label>Cartão<select value={f.cardId||""} onChange={e=>set("cardId",e.target.value)}><option value="">Não vincular</option>{cards.map(c=><option value={c.id} key={c.id}>{c.bank} — {c.name}</option>)}</select></label></>}
    {kind==="account" && <>{input("Nome da conta","name")}{input("Banco","bank")}{input("Saldo atual","balance","number")}<label>Tipo<select value={f.accountType||"checking"} onChange={e=>set("accountType",e.target.value)}><option value="checking">Conta corrente</option><option value="savings">Poupança</option><option value="wallet">Carteira</option></select></label></>}
    {kind==="card" && <>{input("Nome do cartão","name")}{input("Banco","bank")}{input("Limite","limit","number")}{input("Dia de fechamento","closingDay","number")}{input("Dia de vencimento","dueDay","number")}</>}
    {kind==="salary" && <>{input("Descrição","name")}{owner}{input("Salário líquido","amount","number")}{input("Dia do pagamento","payday","number")}</>}
    {kind==="recurring" && <>{input("Conta","description")}{input("Valor","amount","number")}{category}{input("Dia do vencimento","dueDay","number")}{owner}</>}
    {kind==="installment" && <>{input("Compra / parcelamento","description")}{input("Valor total","totalAmount","number")}{input("Número de parcelas","installments","number")}{input("Parcela atual","currentInstallment","number")}{input("Primeiro vencimento","date","date")}{owner}<label>Cartão<select value={f.cardId||""} onChange={e=>set("cardId",e.target.value)}><option value="">Sem cartão</option>{cards.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label></>}
    {kind==="goal" && <>{input("Nome","name")}{input("Meta financeira","target","number")}{input("Valor já guardado","saved","number",false)}{input("Prazo","deadline","date",false)}<label>Tipo<select value={f.goalType||"goal"} onChange={e=>set("goalType",e.target.value)}><option value="goal">Meta</option><option value="emergency">Reserva de emergência</option></select></label></>}
    {kind==="budget" && <>{input("Mês","month","month")}{category}{input("Valor planejado","planned","number")}</>}
    {kind==="transfer" && <><label>Conta de origem<select required value={f.fromAccountId||""} onChange={e=>set("fromAccountId",e.target.value)}><option value="">Selecione</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.bank} — {a.name}</option>)}</select></label><label>Conta de destino<select required value={f.toAccountId||""} onChange={e=>set("toAccountId",e.target.value)}><option value="">Selecione</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.bank} — {a.name}</option>)}</select></label>{input("Valor","amount","number")}{input("Data","date","date")}{input("Descrição","description","text",false)}</>}
    <div className="form-actions"><button type="button" className="secondary" onClick={onDone}>Cancelar</button><button className="primary">Salvar</button></div>
  </form>
}
