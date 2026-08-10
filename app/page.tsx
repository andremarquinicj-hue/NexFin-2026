"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useHousehold } from "@/hooks/useHousehold";
import { useCollection } from "@/hooks/useCollection";
import AuthScreen from "@/components/AuthScreen";
import {
  AccountsPage, BudgetPage, CalendarPage, CardsPage, CouplePage, Dashboard, GoalsPage,
  NotificationsPage, RecurringPage, ReportsPage, SalariesPage, TransactionsPage
} from "@/components/Pages";
import { Account, Budget, Card, Goal, Installment, RecurringBill, Salary, Transaction, Transfer } from "@/types";
import { Bell, CalendarDays, CreditCard, FileBarChart, Landmark, LayoutDashboard, LogOut, Menu, PiggyBank, ReceiptText, Repeat, SlidersHorizontal, Users, Wallet, X } from "lucide-react";

type Page = "dashboard"|"transactions"|"accounts"|"cards"|"salaries"|"recurring"|"goals"|"calendar"|"budget"|"reports"|"notifications"|"couple";
const nav = [
  ["dashboard","Dashboard",LayoutDashboard],
  ["transactions","Receitas e despesas",ReceiptText],
  ["accounts","Bancos e PIX",Landmark],
  ["cards","Cartões e parcelas",CreditCard],
  ["salaries","Salários",Wallet],
  ["recurring","Contas recorrentes",Repeat],
  ["goals","Metas e reserva",PiggyBank],
  ["calendar","Calendário",CalendarDays],
  ["budget","Orçamento mensal",SlidersHorizontal],
  ["reports","Relatórios",FileBarChart],
  ["notifications","Notificações",Bell],
  ["couple","Gerenciar casal",Users]
] as const;

export default function Home() {
  const [user,setUser]=useState<User|null>(null), [authReady,setAuthReady]=useState(false);
  const [page,setPage]=useState<Page>("dashboard"),[mobile,setMobile]=useState(false);
  useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setAuthReady(true)}),[]);
  const {householdId,ready,error}=useHousehold(user);
  const tx=useCollection<Transaction>(householdId,"transactions");
  const accounts=useCollection<Account>(householdId,"accounts");
  const cards=useCollection<Card>(householdId,"cards");
  const salaries=useCollection<Salary>(householdId,"salaries");
  const recurring=useCollection<RecurringBill>(householdId,"recurringBills");
  const installments=useCollection<Installment>(householdId,"installments");
  const goals=useCollection<Goal>(householdId,"goals");
  const budgets=useCollection<Budget>(householdId,"budgets");
  const transfers=useCollection<Transfer>(householdId,"transfers");

  if(!authReady) return <div className="loading">NexFin</div>;
  if(!user) return <AuthScreen/>;
  if(!ready) return <div className="loading">Preparando sua família...</div>;
  if(error) return <div className="loading-error"><div><h2>Não foi possível preparar sua família</h2><p>{error}</p><button className="primary" onClick={()=>window.location.reload()}>Tentar novamente</button><button className="secondary" style={{marginLeft:8}} onClick={()=>signOut(auth)}>Sair</button></div></div>;
  if(!householdId) return <div className="loading">Preparando sua família...</div>;

  const content = {
    dashboard:<Dashboard hid={householdId} tx={tx} accounts={accounts} cards={cards} salaries={salaries} recurring={recurring} installments={installments} goals={goals} budgets={budgets}/>,
    transactions:<TransactionsPage hid={householdId} tx={tx} accounts={accounts} cards={cards}/>,
    accounts:<AccountsPage hid={householdId} accounts={accounts} transfers={transfers}/>,
    cards:<CardsPage hid={householdId} cards={cards} tx={tx} installments={installments}/>,
    salaries:<SalariesPage hid={householdId} salaries={salaries}/>,
    recurring:<RecurringPage hid={householdId} bills={recurring}/>,
    goals:<GoalsPage hid={householdId} goals={goals}/>,
    calendar:<CalendarPage bills={recurring} cards={cards} salaries={salaries} installments={installments}/>,
    budget:<BudgetPage hid={householdId} budgets={budgets} tx={tx}/>,
    reports:<ReportsPage tx={tx} accounts={accounts} cards={cards} salaries={salaries} goals={goals}/>,
    notifications:<NotificationsPage bills={recurring} cards={cards} salaries={salaries} goals={goals}/>,
    couple:<CouplePage hid={householdId} userEmail={user.email||""}/>
  }[page];

  return <div className="app">
    <aside className={mobile?"sidebar open":"sidebar"}>
      <div className="side-head"><div className="logo"><span>N</span>NexFin <b>Casal</b></div><button className="mobile-close" onClick={()=>setMobile(false)}><X/></button></div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={page===id?"active":""} onClick={()=>{setPage(id);setMobile(false)}}><Icon size={18}/><span>{label}</span>{id==="notifications"&&<i className="dot"/>}</button>)}</nav>
      <div className="side-footer"><div className="user-mini"><div className="avatar">{(user.displayName||user.email||"U")[0].toUpperCase()}</div><div><strong>{user.displayName||"Usuário"}</strong><small>{user.email}</small></div></div><button className="logout" onClick={()=>signOut(auth)}><LogOut size={18}/></button></div>
    </aside>
    {mobile&&<div className="sidebar-overlay" onClick={()=>setMobile(false)}/>}
    <main><div className="mobile-top"><button onClick={()=>setMobile(true)}><Menu/></button><div className="logo"><span>N</span>NexFin</div></div>{content}</main>
  </div>
}
