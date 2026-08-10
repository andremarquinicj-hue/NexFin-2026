"use client";
import { FormEvent, useState } from "react";
import {
  createUserWithEmailAndPassword, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, updateProfile
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

export default function AuthScreen() {
  const [mode,setMode] = useState<"login"|"register">("login");
  const [name,setName] = useState("");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  async function submit(e:FormEvent) {
    e.preventDefault(); setError(""); setMessage("");
    try {
      if (mode==="register") {
        const cred = await createUserWithEmailAndPassword(auth,email,password);
        if(name) await updateProfile(cred.user,{displayName:name});
      } else await signInWithEmailAndPassword(auth,email,password);
    } catch { setError("Não foi possível continuar. Confira os dados e tente novamente."); }
  }
  async function reset() {
    if(!email) return setError("Digite seu e-mail primeiro.");
    try { await sendPasswordResetEmail(auth,email); setMessage("E-mail de recuperação enviado."); }
    catch { setError("Não foi possível enviar o e-mail."); }
  }
  return <div className="auth-page">
    <div className="auth-art">
      <div className="logo big"><span>N</span>NexFin <b>Casal</b></div>
      <h1>O dinheiro de vocês,<br/>organizado de verdade.</h1>
      <p>Salários, contas, cartões, metas e decisões do casal em um único lugar.</p>
      <div className="art-card"><strong>Visão do mês</strong><div className="art-money">R$ 12.480,00</div><small>Saldo financeiro consolidado</small></div>
    </div>
    <div className="auth-panel">
      <div className="auth-box">
        <div className="logo mobile-logo"><span>N</span>NexFin Casal</div>
        <h2>{mode==="login"?"Bem-vindos de volta":"Criar conta do casal"}</h2>
        <p>{mode==="login"?"Entre para acessar o planejamento financeiro.":"O primeiro cadastro será o administrador da família."}</p>
        <form onSubmit={submit}>
          {mode==="register" && <label>Nome<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Seu nome"/></label>}
          <label>E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="voce@email.com"/></label>
          <label>Senha<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={6} required placeholder="••••••••"/></label>
          {error && <div className="alert error">{error}</div>}
          {message && <div className="alert ok">{message}</div>}
          <button className="primary full">{mode==="login"?"Entrar":"Criar minha conta"}</button>
        </form>
        <button className="google full" onClick={()=>signInWithPopup(auth,googleProvider)}>Continuar com Google</button>
        {mode==="login" && <button className="link" onClick={reset}>Esqueci minha senha</button>}
        <div className="auth-switch">{mode==="login"?"Ainda não tem conta?":"Já tem uma conta?"} <button className="link" onClick={()=>setMode(mode==="login"?"register":"login")}>{mode==="login"?"Criar conta":"Entrar"}</button></div>
      </div>
    </div>
  </div>
}
