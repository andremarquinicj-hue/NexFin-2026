"use client";

import { useEffect, useState } from "react";
import { User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export function useHousehold(user: User | null) {
  const [householdId, setHouseholdId] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function prepare() {
      setReady(false);
      setError("");

      if (!user) {
        if (!cancelled) {
          setHouseholdId("");
          setReady(true);
        }
        return;
      }

      try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        // Usuário já pertence a uma família.
        if (userSnap.exists() && userSnap.data().householdId) {
          if (!cancelled) {
            setHouseholdId(userSnap.data().householdId as string);
            setReady(true);
          }
          return;
        }

        // Verifica se existe convite para esse e-mail.
        if (user.email) {
          const email = user.email.toLowerCase();
          const inviteRef = doc(db, "invites", email);
          const inviteSnap = await getDoc(inviteRef);

          if (inviteSnap.exists()) {
            const hid = inviteSnap.data().householdId as string;

            await setDoc(doc(db, "households", hid, "members", user.uid), {
              uid: user.uid,
              email,
              name: user.displayName || email.split("@")[0],
              role: "member",
              joinedAt: serverTimestamp()
            });

            await setDoc(userRef, {
              email,
              householdId: hid,
              displayName: user.displayName || "",
              updatedAt: serverTimestamp()
            }, { merge: true });

            if (!cancelled) {
              setHouseholdId(hid);
              setReady(true);
            }
            return;
          }
        }

        // Primeiro acesso: cria a família e o usuário administrador.
        const hid = `home_${user.uid}`;

        await setDoc(doc(db, "households", hid), {
          name: "NexFin Casal",
          ownerUid: user.uid,
          createdAt: serverTimestamp()
        });

        await setDoc(doc(db, "households", hid, "members", user.uid), {
          uid: user.uid,
          email: user.email || "",
          name: user.displayName || (user.email ? user.email.split("@")[0] : "Administrador"),
          role: "owner",
          joinedAt: serverTimestamp()
        });

        await setDoc(userRef, {
          email: user.email || "",
          householdId: hid,
          displayName: user.displayName || "",
          createdAt: serverTimestamp()
        }, { merge: true });

        if (!cancelled) {
          setHouseholdId(hid);
          setReady(true);
        }
      } catch (err: any) {
        console.error("NexFin - erro ao preparar família:", err);
        if (!cancelled) {
          setError(err?.message || "Não foi possível preparar sua família.");
          setReady(true);
        }
      }
    }

    prepare();
    return () => { cancelled = true; };
  }, [user]);

  return { householdId, ready, error };
}
