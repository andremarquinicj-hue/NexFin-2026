"use client";
import { ReactNode, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { brl, csvDownload, daysUntil, monthKey, today } from "@/lib/utils";
import { Account, Budget, Card, Goal, Installment, RecurringBill, Salary, Transaction, Transfer } from "@/types";
import Modal from "./Modal";
import { CreateForm } from "./Forms";
import { Bell, CalendarDays, CreditCard, Landmark, PiggyBank, ReceiptText, Target, TrendingDown, TrendingUp, WalletCards } from "lucide-react";

export function Section({title,subtitle,action,children}:{title:string;subtitle?:string;action?:ReactNode;children:ReactNode}) {
  return <><div className="page-head"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>{children}</>;
}
export const Empty=({text}:{text:string})=><div className="empty">{text}</div>;
const Delete=({hid,col,id}:{hid:string;col:string;id:string})=><button className="danger-link" onClick={()=>confirm("Excluir este registro?")&&deleteDoc(doc(db,"households",hid,col,id))}>Excluir</button>;


export function Dashboard({hid,tx,accounts,cards,salaries,recurring,installments,goals,budgets}:{hid:string;tx:Transaction[];accounts:Account[];cards:Card[];salaries:Salary[];recurring:RecurringBill[];installments:Installment[];goals:Goal[];budgets:Budget[]}) {
  const now = new Date();
  const mk = monthKey(now);
  const monthName = now.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  const monthly = tx.filter(x => x.date?.startsWith(mk));
  const extraIncome = monthly.filter(x=>x.type==="income").reduce((s,x)=>s+Number(x.amount||0),0);
  const salaryIncome = salaries.filter(x=>x.active).reduce((s,x)=>s+Number(x.amount||0),0);
  const income = extraIncome + salaryIncome;
  const expense = monthly.filter(x=>x.type==="expense").reduce((s,x)=>s+Number(x.amount||0),0);
  const balance = accounts.reduce((s,x)=>s+Number(x.balance||0),0);
  const recurringTotal = recurring.filter(x=>x.active).reduce((s,x)=>s+Number(x.amount||0),0);
  const installmentTotal = installments.filter(x=>x.active).reduce((s,x)=>s+Number(x.monthlyAmount||0),0);
  const commitments = recurringTotal + installmentTotal;
  const projected = balance + income - expense - commitments;
  const savings = income - expense - commitments;
  const savingsRate = income > 0 ? Math.max(-100, Math.min(100, (savings/income)*100)) : 0;

  const goalSaved = goals.reduce((s,g)=>s+Number(g.saved||0),0);
  const goalTarget = goals.reduce((s,g)=>s+Number(g.target||0),0);
  const goalPct = goalTarget ? Math.min(100,(goalSaved/goalTarget)*100) : 0;

  const cardEstimated = cards.reduce((sum,c)=>{
    const direct = monthly.filter(t=>t.cardId===c.id && t.type==="expense").reduce((s,t)=>s+Number(t.amount||0),0);
    const parcel = installments.filter(i=>i.cardId===c.id && i.active).reduce((s,i)=>s+Number(i.monthlyAmount||0),0);
    return sum + direct + parcel;
  },0);

  const categoryMap = new Map<string,number>();
  monthly.filter(t=>t.type==="expense").forEach(t=>{
    categoryMap.set(t.category,(categoryMap.get(t.category)||0)+Number(t.amount||0));
  });
  const categories = Array.from(categoryMap.entries())
    .sort((a,b)=>b[1]-a[1])
    .slice(0,5);
  const maxCat = Math.max(...categories.map(x=>x[1]),1);

  const nextBills = recurring
    .filter(x=>x.active)
    .map(x=>{
      let due = new Date(now.getFullYear(), now.getMonth(), Math.min(28, Number(x.dueDay||1)));
      if(due.getTime() < new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()){
        due = new Date(now.getFullYear(), now.getMonth()+1, Math.min(28, Number(x.dueDay||1)));
      }
      return {...x,dueDate:due};
    })
    .sort((a,b)=>a.dueDate.getTime()-b.dueDate.getTime())
    .slice(0,4);

  const latest=[...tx]
    .sort((a,b)=>(b.date||"").localeCompare(a.date||""))
    .slice(0,6);

  const accountSorted=[...accounts].sort((a,b)=>Number(b.balance||0)-Number(a.balance||0)).slice(0,4);

  return <Section title="Dashboard executivo" subtitle={`Visão consolidada de ${monthName}.`}>
    <div className="dash-hero">
      <div>
        <span className="eyebrow">Patrimônio disponível</span>
        <div className="hero-value">{brl(balance)}</div>
        <div className="hero-meta">
          <span className={projected>=0?"positive-chip":"negative-chip"}>
            {projected>=0?"Projeção positiva":"Atenção ao fluxo"} · {brl(projected)}
          </span>
          <span className="hero-note">Atualizado com os dados do casal</span>
        </div>
      </div>
      <div className="hero-score">
        <span>Taxa de economia</span>
        <strong className={savingsRate>=0?"green":"red"}>{savingsRate.toFixed(0)}%</strong>
        <small>{savingsRate>=20?"Excelente ritmo":savingsRate>=0?"Dentro do planejado":"Gastos acima da renda"}</small>
      </div>
    </div>

    <div className="kpi-grid pro-kpis">
      <KPI icon={<TrendingUp/>} label="Renda prevista" value={brl(income)} tone="green"/>
      <KPI icon={<TrendingDown/>} label="Gastos lançados" value={brl(expense)} tone="red"/>
      <KPI icon={<ReceiptText/>} label="Compromissos futuros" value={brl(commitments)} />
      <KPI icon={<CreditCard/>} label="Faturas estimadas" value={brl(cardEstimated)} />
    </div>

    <div className="dashboard-pro-grid">
      <div className="panel cashflow-card">
        <div className="panel-title">
          <div><h2>Fluxo financeiro</h2><span>Entradas x saídas do mês</span></div>
          <span className="month-pill">{mk}</span>
        </div>

        <div className="cashflow-summary">
          <div><small>Entradas</small><strong className="green">{brl(income)}</strong></div>
          <div><small>Saídas + compromissos</small><strong>{brl(expense+commitments)}</strong></div>
          <div><small>Resultado projetado</small><strong className={savings>=0?"green":"red"}>{brl(savings)}</strong></div>
        </div>

        <div className="finance-bars">
          <Bar label="Renda" value={income} max={Math.max(income,expense+commitments,1)} positive/>
          <Bar label="Despesas já lançadas" value={expense} max={Math.max(income,expense+commitments,1)}/>
          <Bar label="Contas + parcelas futuras" value={commitments} max={Math.max(income,expense+commitments,1)}/>
        </div>
      </div>

      <div className="panel goal-pro-card">
        <div className="panel-title">
          <div><h2>Metas do casal</h2><span>Patrimônio reservado para objetivos</span></div>
          <Target size={18}/>
        </div>
        <div className="goal-ring">
          <div className="goal-ring-inner">
            <strong>{goalPct.toFixed(0)}%</strong>
            <small>concluído</small>
          </div>
        </div>
        <div className="goal-copy">
          <strong>{brl(goalSaved)}</strong>
          <span>de {brl(goalTarget)}</span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <div><h2>Gastos por categoria</h2><span>Onde o dinheiro mais saiu neste mês</span></div>
          <TrendingDown size={18}/>
        </div>
        <div className="category-bars">
          {categories.length ? categories.map(([name,value])=>
            <div className="category-row" key={name}>
              <div><span>{name}</span><b>{brl(value)}</b></div>
              <div className="category-track"><i style={{width:`${Math.min(100,value/maxCat*100)}%`}}/></div>
            </div>
          ) : <Empty text="Os gastos por categoria aparecerão aqui."/>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <div><h2>Próximos compromissos</h2><span>Contas recorrentes a vencer</span></div>
          <CalendarDays size={18}/>
        </div>
        {nextBills.length ? nextBills.map(b=>
          <div className="compact-row" key={b.id}>
            <div className="date-badge">
              <strong>{b.dueDate.getDate()}</strong>
              <span>{b.dueDate.toLocaleDateString("pt-BR",{month:"short"}).replace(".","")}</span>
            </div>
            <div className="compact-copy">
              <strong>{b.description}</strong>
              <small>{b.category} · {b.owner}</small>
            </div>
            <b>{brl(b.amount)}</b>
          </div>
        ) : <Empty text="Nenhuma conta recorrente cadastrada."/>}
      </div>

      <div className="panel span2">
        <div className="panel-title">
          <div><h2>Últimos lançamentos</h2><span>Movimentações recentes do casal</span></div>
          <ReceiptText size={18}/>
        </div>
        {latest.length ? latest.map(x=>
          <div className="list-row premium-row" key={x.id}>
            <div className={`tx-icon ${x.type==="income"?"in":"out"}`}>
              {x.type==="income"?<TrendingUp size={17}/>:<TrendingDown size={17}/>}
            </div>
            <div className="tx-main">
              <strong>{x.description}</strong>
              <small>{x.category} · {x.owner} · {x.date}</small>
            </div>
            <b className={x.type==="income"?"green":"red"}>{x.type==="income"?"+":"-"} {brl(x.amount)}</b>
          </div>
        ) : <Empty text="Ainda não há lançamentos."/>}
      </div>

      <div className="panel">
        <div className="panel-title">
          <div><h2>Contas bancárias</h2><span>Saldos disponíveis</span></div>
          <Landmark size={18}/>
        </div>
        {accountSorted.length ? accountSorted.map(a=>
          <div className="account-line" key={a.id}>
            <div><strong>{a.bank}</strong><small>{a.name}</small></div>
            <b>{brl(a.balance)}</b>
          </div>
        ) : <Empty text="Cadastre suas contas bancárias."/>}
      </div>
    </div>
  </Section>
}
function KPI({icon,label,value,tone}:{icon:ReactNode;label:string;value:string;tone?:string}) { return <div className="kpi"><div className={`kpi-icon ${tone||""}`}>{icon}</div><div><small>{label}</small><strong className={tone||""}>{value}</strong></div></div> }
function Bar({label,value,max,positive}:{label:string;value:number;max:number;positive?:boolean}) { return <div className="bar-row"><div><span>{label}</span><b>{brl(value)}</b></div><div className="bar"><i className={positive?"positive":""} style={{width:`${Math.min(100,value/max*100)}%`}}/></div></div> }

export function TransactionsPage({hid,tx,accounts,cards}:{hid:string;tx:Transaction[];accounts:Account[];cards:Card[]}) {
  const [open,setOpen]=useState(false); const [filter,setFilter]=useState("");
  const view=[...tx].filter(x=>(x.description+x.category+x.owner).toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date));
  return <Section title="Receitas e despesas" subtitle="Tudo que entra e sai do orçamento." action={<button className="primary" onClick={()=>setOpen(true)}>+ Novo lançamento</button>}>
    <div className="panel"><input className="search" placeholder="Pesquisar lançamento..." value={filter} onChange={e=>setFilter(e.target.value)}/><div className="table-wrap"><table><thead><tr><th>Descrição</th><th>Categoria</th><th>Responsável</th><th>Data</th><th>Valor</th><th/></tr></thead><tbody>{view.map(x=><tr key={x.id}><td><b>{x.description}</b></td><td>{x.category}</td><td>{x.owner}</td><td>{x.date}</td><td className={x.type==="income"?"green":"red"}>{x.type==="income"?"+":"-"} {brl(x.amount)}</td><td><Delete hid={hid} col="transactions" id={x.id}/></td></tr>)}</tbody></table></div>{!view.length&&<Empty text="Nenhum lançamento encontrado."/>}</div>
    {open&&<Modal title="Novo lançamento" onClose={()=>setOpen(false)}><CreateForm kind="transaction" hid={hid} accounts={accounts} cards={cards} onDone={()=>setOpen(false)}/></Modal>}
  </Section>
}

export function AccountsPage({hid,accounts,transfers}:{hid:string;accounts:Account[];transfers:Transfer[]}) {
  const [open,setOpen]=useState<"account"|"transfer"|null>(null);
  return <Section title="Bancos e PIX" subtitle="Saldos e transferências entre as contas do casal." action={<div className="actions-inline"><button className="secondary" onClick={()=>setOpen("transfer")}>Transferir / PIX</button><button className="primary" onClick={()=>setOpen("account")}>+ Conta</button></div>}>
    <div className="cards-grid">{accounts.map(a=><div className="bank-card" key={a.id}><div className="bank-top"><span>{a.bank}</span><Landmark size={19}/></div><h3>{a.name}</h3><strong>{brl(a.balance)}</strong><small>{a.type}</small><Delete hid={hid} col="accounts" id={a.id}/></div>)}{!accounts.length&&<div className="panel"><Empty text="Cadastre as contas bancárias do casal."/></div>}</div>
    <div className="panel mt"><div className="panel-title"><h2>Últimas transferências</h2></div>{[...transfers].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(t=><div className="list-row" key={t.id}><div><strong>{t.description||"Transferência"}</strong><small>{accounts.find(a=>a.id===t.fromAccountId)?.name||"Origem"} → {accounts.find(a=>a.id===t.toAccountId)?.name||"Destino"} · {t.date}</small></div><b>{brl(t.amount)}</b></div>)}</div>
    {open&&<Modal title={open==="account"?"Nova conta":"Transferência / PIX"} onClose={()=>setOpen(null)}><CreateForm kind={open} hid={hid} accounts={accounts} onDone={()=>setOpen(null)}/></Modal>}
  </Section>
}

export function CardsPage({hid,cards,tx,installments}:{hid:string;cards:Card[];tx:Transaction[];installments:Installment[]}) {
  const [open,setOpen]=useState<"card"|"installment"|null>(null);
  return <Section title="Cartões de crédito" subtitle="Limites, vencimentos, compras e parcelamentos." action={<div className="actions-inline"><button className="secondary" onClick={()=>setOpen("installment")}>+ Parcelamento</button><button className="primary" onClick={()=>setOpen("card")}>+ Cartão</button></div>}>
    <div className="cards-grid">{cards.map(c=>{const spent=tx.filter(t=>t.cardId===c.id&&t.type==="expense").reduce((s,t)=>s+t.amount,0)+installments.filter(i=>i.cardId===c.id&&i.active).reduce((s,i)=>s+i.monthlyAmount,0);return <div className="credit-card" key={c.id}><div className="bank-top"><span>{c.bank}</span><WalletCards/></div><h3>{c.name}</h3><div className="card-amount">{brl(spent)}</div><small>Fatura estimada · Limite {brl(c.limit)}</small><div className="limitbar"><i style={{width:`${Math.min(100,spent/c.limit*100)}%`}}/></div><div className="card-foot"><span>Fecha dia {c.closingDay}</span><span>Vence dia {c.dueDay}</span></div><Delete hid={hid} col="cards" id={c.id}/></div>})}{!cards.length&&<div className="panel"><Empty text="Cadastre o primeiro cartão."/></div>}</div>
    <div className="panel mt"><div className="panel-title"><h2>Parcelamentos ativos</h2></div>{installments.filter(i=>i.active).map(i=><div className="list-row" key={i.id}><div><strong>{i.description}</strong><small>Parcela {i.currentInstallment}/{i.installments} · {i.owner}</small></div><div className="right"><b>{brl(i.monthlyAmount)}/mês</b><Delete hid={hid} col="installments" id={i.id}/></div></div>)}{!installments.length&&<Empty text="Nenhum parcelamento."/>}</div>
    {open&&<Modal title={open==="card"?"Novo cartão":"Novo parcelamento"} onClose={()=>setOpen(null)}><CreateForm kind={open} hid={hid} cards={cards} onDone={()=>setOpen(null)}/></Modal>}
  </Section>
}

export function SalariesPage({hid,salaries}:{hid:string;salaries:Salary[]}) {
  const [open,setOpen]=useState(false);
  return <Section title="Salários" subtitle="Rendas recorrentes do casal." action={<button className="primary" onClick={()=>setOpen(true)}>+ Salário</button>}>
    <div className="cards-grid">{salaries.map(s=><div className="panel" key={s.id}><span className="pill">{s.owner}</span><h3>{s.name}</h3><div className="big-number green">{brl(s.amount)}</div><p className="muted">Pagamento previsto: dia {s.payday}</p><Delete hid={hid} col="salaries" id={s.id}/></div>)}{!salaries.length&&<div className="panel"><Empty text="Cadastre os salários líquidos."/></div>}</div>
    {open&&<Modal title="Novo salário" onClose={()=>setOpen(false)}><CreateForm kind="salary" hid={hid} onDone={()=>setOpen(false)}/></Modal>}
  </Section>
}

export function RecurringPage({hid,bills}:{hid:string;bills:RecurringBill[]}) {
  const [open,setOpen]=useState(false);
  return <Section title="Contas recorrentes" subtitle="Água, luz, internet, financiamentos e assinaturas." action={<button className="primary" onClick={()=>setOpen(true)}>+ Conta recorrente</button>}>
    <div className="panel">{bills.map(b=><div className="list-row" key={b.id}><div><strong>{b.description}</strong><small>{b.category} · {b.owner} · vence dia {b.dueDay}</small></div><div className="right"><b>{brl(b.amount)}</b><Delete hid={hid} col="recurringBills" id={b.id}/></div></div>)}{!bills.length&&<Empty text="Nenhuma conta recorrente cadastrada."/>}</div>
    {open&&<Modal title="Nova conta recorrente" onClose={()=>setOpen(false)}><CreateForm kind="recurring" hid={hid} onDone={()=>setOpen(false)}/></Modal>}
  </Section>
}

export function GoalsPage({hid,goals}:{hid:string;goals:Goal[]}) {
  const [open,setOpen]=useState(false);
  async function add(g:Goal) { const v=prompt("Quanto deseja adicionar à meta?"); if(!v) return; await updateDoc(doc(db,"households",hid,"goals",g.id),{saved:g.saved+Number(v)}) }
  return <Section title="Metas e reserva" subtitle="Objetivos do casal e reserva de emergência." action={<button className="primary" onClick={()=>setOpen(true)}>+ Nova meta</button>}>
    <div className="cards-grid">{goals.map(g=>{const pct=g.target?Math.min(100,g.saved/g.target*100):0;return <div className="panel" key={g.id}><span className="pill">{g.type==="emergency"?"Reserva de emergência":"Meta"}</span><h3>{g.name}</h3><div className="goal-values"><strong>{brl(g.saved)}</strong><span>/ {brl(g.target)}</span></div><div className="progress"><i style={{width:pct+"%"}}/></div><p className="muted">{pct.toFixed(0)}% concluído {g.deadline?`· prazo ${g.deadline}`:""}</p><div className="actions-inline"><button className="secondary small" onClick={()=>add(g)}>Adicionar valor</button><Delete hid={hid} col="goals" id={g.id}/></div></div>})}{!goals.length&&<div className="panel"><Empty text="Crie uma meta ou sua reserva de emergência."/></div>}</div>
    {open&&<Modal title="Nova meta" onClose={()=>setOpen(false)}><CreateForm kind="goal" hid={hid} onDone={()=>setOpen(false)}/></Modal>}
  </Section>
}

export function CalendarPage({bills,cards,salaries,installments}:{bills:RecurringBill[];cards:Card[];salaries:Salary[];installments:Installment[]}) {
  const now=new Date(), year=now.getFullYear(), month=now.getMonth(), days=new Date(year,month+1,0).getDate(), offset=new Date(year,month,1).getDay();
  const events=(day:number)=>[
    ...salaries.filter(s=>s.payday===day).map(s=>({t:s.name,k:"income"})),
    ...bills.filter(b=>b.dueDay===day).map(b=>({t:b.description,k:"bill"})),
    ...cards.filter(c=>c.dueDay===day).map(c=>({t:`Vence ${c.name}`,k:"card"})),
    ...cards.filter(c=>c.closingDay===day).map(c=>({t:`Fecha ${c.name}`,k:"close"})),
  ];
  return <Section title="Calendário financeiro" subtitle="Vencimentos, salários e datas importantes.">
    <div className="panel calendar"><div className="calendar-head">{["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(x=><b key={x}>{x}</b>)}</div><div className="calendar-grid">{Array.from({length:offset}).map((_,i)=><div className="day blank" key={"b"+i}/>)}
    {Array.from({length:days},(_,i)=>i+1).map(d=><div className={`day ${d===now.getDate()?"today":""}`} key={d}><strong>{d}</strong>{events(d).slice(0,4).map((e,i)=><span className={`event ${e.k}`} key={i}>{e.t}</span>)}</div>)}</div></div>
  </Section>
}

export function BudgetPage({hid,budgets,tx}:{hid:string;budgets:Budget[];tx:Transaction[]}) {
  const [open,setOpen]=useState(false), mk=monthKey();
  const cats=["Casa","Mercado","Transporte","Saúde","Lazer","Educação","Assinaturas","Cartão","Outros"];
  const rows=cats.map(category=>{const planned=budgets.filter(b=>b.month===mk&&b.category===category).reduce((s,b)=>s+b.planned,0);const actual=tx.filter(t=>t.type==="expense"&&t.date.startsWith(mk)&&t.category===category).reduce((s,t)=>s+t.amount,0);return {category,planned,actual,diff:planned-actual}});
  return <Section title="Orçamento mensal" subtitle="Planejado x realizado por categoria." action={<button className="primary" onClick={()=>setOpen(true)}>+ Planejamento</button>}>
    <div className="panel"><div className="table-wrap"><table><thead><tr><th>Categoria</th><th>Planejado</th><th>Realizado</th><th>Disponível</th><th>Uso</th></tr></thead><tbody>{rows.map(r=><tr key={r.category}><td><b>{r.category}</b></td><td>{brl(r.planned)}</td><td>{brl(r.actual)}</td><td className={r.diff>=0?"green":"red"}>{brl(r.diff)}</td><td><div className="mini-progress"><i style={{width:`${r.planned?Math.min(100,r.actual/r.planned*100):0}%`}}/></div></td></tr>)}</tbody></table></div></div>
    {open&&<Modal title="Planejar categoria" onClose={()=>setOpen(false)}><CreateForm kind="budget" hid={hid} onDone={()=>setOpen(false)}/></Modal>}
  </Section>
}

export function ReportsPage({tx,accounts,cards,salaries,goals}:{tx:Transaction[];accounts:Account[];cards:Card[];salaries:Salary[];goals:Goal[]}) {
  const mk=monthKey(), monthly=tx.filter(t=>t.date.startsWith(mk)), inc=monthly.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0)+salaries.reduce((s,x)=>s+x.amount,0), exp=monthly.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  return <Section title="Relatórios" subtitle="Fechamento mensal e exportação dos dados.">
    <div className="report-actions no-print"><button className="primary" onClick={()=>window.print()}>Gerar / salvar PDF</button><button className="secondary" onClick={()=>csvDownload(tx.map(t=>({Data:t.date,Descrição:t.description,Categoria:t.category,Responsável:t.owner,Tipo:t.type,Valor:t.amount})),"nexfin-lancamentos.csv")}>Exportar CSV</button></div>
    <div className="report panel"><div className="report-brand"><div className="logo"><span>N</span>NexFin Casal</div><b>Relatório mensal · {mk}</b></div><h1>Resumo financeiro</h1><div className="report-kpis"><div><small>Receitas</small><strong>{brl(inc)}</strong></div><div><small>Despesas</small><strong>{brl(exp)}</strong></div><div><small>Resultado</small><strong>{brl(inc-exp)}</strong></div><div><small>Saldo em bancos</small><strong>{brl(accounts.reduce((s,a)=>s+a.balance,0))}</strong></div></div>
    <h2>Lançamentos do mês</h2><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th></tr></thead><tbody>{monthly.map(t=><tr key={t.id}><td>{t.date}</td><td>{t.description}</td><td>{t.category}</td><td>{t.type==="expense"?"-":"+"} {brl(t.amount)}</td></tr>)}</tbody></table>
    <h2>Metas</h2>{goals.map(g=><p key={g.id}>{g.name}: <b>{brl(g.saved)}</b> de {brl(g.target)}</p>)}</div>
  </Section>
}

export function NotificationsPage({bills,cards,salaries,goals}:{bills:RecurringBill[];cards:Card[];salaries:Salary[];goals:Goal[]}) {
  const day=new Date().getDate();
  const notes:any[]=[];
  bills.filter(b=>b.active).forEach(b=>{let d=b.dueDay-day;if(d>=0&&d<=5)notes.push({title:b.description,text:d===0?"Vence hoje":`Vence em ${d} dia(s)`,type:d<=1?"warn":"info"})});
  cards.forEach(c=>{let d=c.dueDay-day;if(d>=0&&d<=5)notes.push({title:`Fatura ${c.name}`,text:d===0?"Vence hoje":`Vence em ${d} dia(s)`,type:"warn"}); if(c.closingDay===day)notes.push({title:c.name,text:"A fatura fecha hoje.",type:"info"})});
  salaries.forEach(s=>{if(s.payday===day)notes.push({title:s.name,text:"Pagamento previsto para hoje.",type:"ok"})});
  goals.forEach(g=>{if(g.target>0&&g.saved>=g.target)notes.push({title:g.name,text:"Meta atingida! 🎉",type:"ok"})});
  return <Section title="Notificações" subtitle="Alertas financeiros calculados a partir dos seus dados."><div className="panel">{notes.map((n,i)=><div className="notification" key={i}><div className={`notif-icon ${n.type}`}><Bell size={18}/></div><div><strong>{n.title}</strong><p>{n.text}</p></div></div>)}{!notes.length&&<Empty text="Tudo certo. Nenhum alerta importante agora."/>}</div></Section>
}

export function CouplePage({hid,userEmail}:{hid:string;userEmail:string}) {
  const [email,setEmail]=useState(""); const [msg,setMsg]=useState("");
  async function invite() {
    const e=email.trim().toLowerCase(); if(!e) return;
    await setDoc(doc(db,"invites",e),{email:e,householdId:hid,status:"pending",invitedBy:userEmail,createdAt:serverTimestamp()});
    setMsg("Convite registrado. A outra pessoa deve criar/entrar com exatamente esse e-mail.");
  }
  return <Section title="Gerenciamento do casal" subtitle="Cada pessoa usa seu próprio login, mas os dados são compartilhados.">
    <div className="panel narrow"><h2>Convidar sua esposa / parceiro(a)</h2><p className="muted">Informe o e-mail que a pessoa usará no NexFin.</p><label>E-mail<input value={email} onChange={e=>setEmail(e.target.value)} type="email" placeholder="email@exemplo.com"/></label><button className="primary mt-sm" onClick={invite}>Gerar convite</button>{msg&&<div className="alert ok mt-sm">{msg}</div>}<div className="codebox"><small>ID da família</small><code>{hid}</code></div></div>
  </Section>
}
