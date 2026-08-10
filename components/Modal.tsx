"use client";
import { ReactNode } from "react";
export default function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  return <div className="backdrop" onMouseDown={e=>{if(e.target===e.currentTarget) onClose()}}>
    <div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}>×</button></div>{children}</div>
  </div>
}
