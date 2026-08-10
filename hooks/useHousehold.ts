"use client";
import { useEffect, useState } from "react";
import { User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export function useHousehold(user: User | null) {
  const [householdId, setHouseholdId] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) { setHouseholdId(""); setReady(true); return; }
    (async () => {
      const uref = doc(db, "users", user.uid);
      const us = await getDoc(uref);
      if (us.exists() && us.data().householdId) {
        setHouseholdId(us.data().householdId); setReady(true); return;
      }

      if (user.email) {
        const invite = await getDoc(doc(db, "invites", user.email.toLowerCase()));
        if (invite.exists()) {
          const hid = invite.data().householdId as string;
          await setDoc(doc(db, "households", hid, "members", user.uid), {
            uid: user.uid, email: user.email, name: user.displayName || user.email.split("@")[0],
            role: "member", joinedAt: serverTimestamp()
          });
          await setDoc(uref, { email: user.email, householdId: hid, displayName: user.displayName || "", updatedAt: serverTimestamp() }, { merge: true });
          setHouseholdId(hid); setReady(true); return;
        }
      }

      const hid = `home_${user.uid}`;
      await setDoc(doc(db, "households", hid), { name: "NexFin Casal", createdAt: serverTimestamp(), ownerUid: user.uid });
      await setDoc(doc(db, "households", hid, "members", user.uid), {
        uid: user.uid, email: user.email || "", name: user.displayName || "Administrador", role: "owner", joinedAt: serverTimestamp()
      });
      await setDoc(uref, { email: user.email || "", householdId: hid, displayName: user.displayName || "", createdAt: serverTimestamp() }, { merge: true });
      setHouseholdId(hid); setReady(true);
    })().catch(() => setReady(true));
  }, [user]);

  return { householdId, ready };
}
