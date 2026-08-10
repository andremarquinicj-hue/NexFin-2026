"use client";
import { useEffect, useState } from "react";
import { collection, onSnapshot, QueryDocumentSnapshot, DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase";

export function useCollection<T>(householdId: string, name: string) {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    if (!householdId) return;
    return onSnapshot(collection(db, "households", householdId, name), snap => {
      setItems(snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => ({ id: d.id, ...d.data() } as T)));
    });
  }, [householdId, name]);
  return items;
}
