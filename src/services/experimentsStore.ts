import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { LabNotebookEntry, SimulationModuleId } from '../sim/types';
import {
  EXPERIMENT_LIMITS,
  SIMULATION_MODULE_IDS,
  sanitizeExperimentId,
  sanitizeExperimentPayload,
} from './experimentValidation';

export { EXPERIMENT_LIMITS, sanitizeExperimentId, sanitizeExperimentPayload };

const MAX_USER_NOTEBOOK_DOCS = 100;
const MAX_ADMIN_SUPERVISION_DOCS = 100;

function toSafeModuleId(raw: unknown): SimulationModuleId {
  const candidate = String(raw ?? '') as SimulationModuleId;
  return SIMULATION_MODULE_IDS.includes(candidate) ? candidate : 'titration';
}

export function subscribeUserExperiments(
  userId: string,
  onData: (entries: LabNotebookEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'experiments';
  const q = query(
    collection(db, path),
    where('ownerId', '==', userId),
    limit(MAX_USER_NOTEBOOK_DOCS)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: { entry: LabNotebookEntry; sortMs: number }[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const createdMs =
          typeof d.createdAt?.toMillis === 'function' ? d.createdAt.toMillis() : 0;
        items.push({
          sortMs: createdMs,
          entry: {
            id: docSnap.id,
            timestamp: String(d.timestamp ?? ''),
            module: toSafeModuleId(d.module),
            title: String(d.title ?? ''),
            summary: String(d.summary ?? ''),
            keyMetricLabel: String(d.keyMetricLabel ?? ''),
            keyMetricValue: String(d.keyMetricValue ?? ''),
            statusText: String(d.statusText ?? ''),
          },
        });
      });
      items.sort((a, b) => b.sortMs - a.sortMs);
      onData(items.map((i) => i.entry));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface AdminExperimentRecord {
  ownerId: string;
  entry: LabNotebookEntry;
}

export function subscribeAllExperimentsForAdmin(
  onData: (records: AdminExperimentRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'experiments';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(MAX_ADMIN_SUPERVISION_DOCS)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: { record: AdminExperimentRecord; sortMs: number }[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const createdMs =
          typeof d.createdAt?.toMillis === 'function' ? d.createdAt.toMillis() : 0;
        items.push({
          sortMs: createdMs,
          record: {
            ownerId: String(d.ownerId ?? ''),
            entry: {
              id: docSnap.id,
              timestamp: String(d.timestamp ?? ''),
              module: toSafeModuleId(d.module),
              title: String(d.title ?? ''),
              summary: String(d.summary ?? ''),
              keyMetricLabel: String(d.keyMetricLabel ?? ''),
              keyMetricValue: String(d.keyMetricValue ?? ''),
              statusText: String(d.statusText ?? ''),
            },
          },
        });
      });
      items.sort((a, b) => b.sortMs - a.sortMs);
      onData(items.map((i) => i.record));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveExperimentToFirestore(
  userId: string,
  entry: LabNotebookEntry,
  sheetSpreadsheetId?: string
): Promise<string> {
  const safeId = sanitizeExperimentId(entry.id);
  const path = `experiments/${safeId}`;
  const payload = sanitizeExperimentPayload(userId, entry, sheetSpreadsheetId);

  try {
    await setDoc(doc(db, 'experiments', safeId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteExperimentFromFirestore(experimentId: string): Promise<void> {
  const safeId = sanitizeExperimentId(experimentId);
  const path = `experiments/${safeId}`;
  try {
    await deleteDoc(doc(db, 'experiments', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateExperimentSheetLink(
  experimentId: string,
  sheetSpreadsheetId: string
): Promise<void> {
  const safeId = sanitizeExperimentId(experimentId);
  const path = `experiments/${safeId}`;
  const cleanSheetId = sheetSpreadsheetId
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, EXPERIMENT_LIMITS.sheetIdMax);

  try {
    await updateDoc(doc(db, 'experiments', safeId), {
      sheetSpreadsheetId: cleanSheetId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
