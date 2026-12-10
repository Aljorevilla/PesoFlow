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
import { db, isFirebaseConfigured } from '@/lib/firebase';
import type { BillItem } from '@/types/bills';
import type { PaymentStatus } from '@/types/status';

const STORAGE_PREFIX = 'pesoflow_bills_';

function loadLocalBills(userId: string): BillItem[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (raw) {
      return JSON.parse(raw) as BillItem[];
    }
  } catch {
    // fallback
  }
  return [];
}

export function useBills(userId: string | undefined) {
  const [bills, setBills] = useState<BillItem[]>(() =>
    userId && !isFirebaseConfigured ? loadLocalBills(userId) : [],
  );

  useEffect(() => {
    if (!userId) return;

    if (isFirebaseConfigured && db) {
      const q = query(
        collection(db, 'users', userId, 'bills'),
        orderBy('dueDate', 'asc'),
      );
      const unsubscribe = onSnapshot(q, (snap) => {
        setBills(snap.docs.map((d) => d.data() as BillItem));
      });
      return () => unsubscribe();
    }

    setBills(loadLocalBills(userId));
  }, [userId]);

  const saveBill = async (bill: Omit<BillItem, 'id'>, existingId?: string) => {
    if (!userId) return;
    const id = existingId ?? `bill-${Date.now()}`;
    const nextItem: BillItem = { ...bill, id };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', userId, 'bills', id), nextItem, { merge: true });
    } else {
      setBills((prev) => {
        const exists = prev.some((b) => b.id === id);
        const next = exists
          ? prev.map((b) => (b.id === id ? nextItem : b))
          : [...prev, nextItem];
        localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
        return next;
      });
    }
  };

  const deleteBill = async (id: string) => {
    if (!userId) return;

    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'users', userId, 'bills', id));
    } else {
      setBills((prev) => {
        const next = prev.filter((b) => b.id !== id);
        localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
        return next;
      });
    }
  };

  const setBillStatus = async (
    bill: BillItem,
    status: PaymentStatus,
    monthKey: string,
  ) => {
    const updated: BillItem = bill.isRecurring
      ? {
          ...bill,
          statusByPeriod: {
            ...(bill.statusByPeriod ?? {}),
            [monthKey]: status,
          },
        }
      : { ...bill, status };

    const { id, ...rest } = updated;
    await saveBill(rest, id);
  };

  return { bills, saveBill, deleteBill, setBillStatus };
}
