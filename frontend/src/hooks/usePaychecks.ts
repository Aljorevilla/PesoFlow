import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { INITIAL_PAYCHECKS } from '@/data/mockFinance';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import type { Paycheck } from '@/types/finance';

const STORAGE_PREFIX = 'pesoflow_paychecks_';

function loadLocalPaychecks(userId: string): Paycheck[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (raw) {
      return JSON.parse(raw) as Paycheck[];
    }
  } catch {
    // fallback
  }
  return INITIAL_PAYCHECKS;
}

export function usePaychecks(userId: string | undefined) {
  const [paychecks, setPaychecks] = useState<Paycheck[]>(() =>
    userId && !isFirebaseConfigured ? loadLocalPaychecks(userId) : INITIAL_PAYCHECKS,
  );

  useEffect(() => {
    if (!userId) return;

    if (isFirebaseConfigured && db) {
      const q = query(
        collection(db, 'users', userId, 'paychecks'),
        orderBy('payDate', 'desc'),
      );
      const unsubscribe = onSnapshot(q, (snap) => {
        const items = snap.docs.map((d) => d.data() as Paycheck);
        setPaychecks(items);
      });
      return () => unsubscribe();
    }

    setPaychecks(loadLocalPaychecks(userId));
  }, [userId]);

  const savePaycheck = async (paycheck: Omit<Paycheck, 'id'>) => {
    if (!userId) return;
    const id = `pay-${Date.now()}`;
    const nextItem: Paycheck = { ...paycheck, id };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', userId, 'paychecks', id), nextItem);
    } else {
      setPaychecks((prev) => {
        const next = [nextItem, ...prev].sort((a, b) =>
          b.payDate.localeCompare(a.payDate),
        );
        localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
        return next;
      });
    }
  };

  const updatePaycheck = async (
    id: string,
    partial: Partial<Omit<Paycheck, 'id'>>,
  ) => {
    if (!userId) return;

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', userId, 'paychecks', id), partial, { merge: true });
    } else {
      setPaychecks((prev) => {
        const next = prev
          .map((p) => (p.id === id ? { ...p, ...partial } : p))
          .sort((a, b) => b.payDate.localeCompare(a.payDate));
        localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
        return next;
      });
    }
  };

  const deletePaycheck = async (id: string) => {
    if (!userId) return;

    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'users', userId, 'paychecks', id));
    } else {
      setPaychecks((prev) => {
        const next = prev.filter((p) => p.id !== id);
        localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
        return next;
      });
    }
  };

  return { paychecks, savePaycheck, updatePaycheck, deletePaycheck };
}
