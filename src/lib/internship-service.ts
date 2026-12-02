import type { Auth } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  updateDoc,
  serverTimestamp,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "../../backend/firebaseConfig.js";
import { sampleInternships, type Internship } from "./sample-internships";

/** An application document, as written by backend/internship-app.js. */
export type Application = {
  id: string;
  studentId?: string;
  employerId?: string;
  jobId?: string;
  jobTitle?: string;
  company?: string;
  location?: string;
  fullLegalName?: string;
  contactEmail?: string;
  phoneNumber?: string;
  school?: string;
  course?: string;
  resumeUrl?: string;
  status?: string;
  appliedAt?: Timestamp | null;
};

/** The signed-in user, or null when signed out or Firebase isn't configured. */
export function currentUser() {
  return (auth as Auth | null)?.currentUser ?? null;
}

export function toMillis(value: unknown) {
  const timestamp = value as { toMillis?: () => number } | null | undefined;
  return typeof timestamp?.toMillis === "function" ? timestamp.toMillis() : 0;
}

/** Newest first, by a Firestore timestamp field. */
export function sortNewestFirst<T>(items: T[], field: keyof T) {
  return [...items].sort((a, b) => toMillis(b[field]) - toMillis(a[field]));
}

/** Live list of the employer's internship postings. Returns a function that stops listening. */
export function subscribeEmployerInternships(
  employerId: string,
  onData: (items: (Internship & { createdAt?: Timestamp | null })[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, "internships"), where("employerId", "==", employerId)),
    (snapshot) => onData(sortNewestFirst(
      snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Internship & { createdAt?: Timestamp | null }),
      "createdAt",
    )),
    onError,
  );
}

/** Live list of applications sent to the employer, newest first. Returns a function that stops listening. */
export function subscribeEmployerApplications(
  employerId: string,
  onData: (items: Application[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, "applications"), where("employerId", "==", employerId)),
    (snapshot) => onData(sortNewestFirst(
      snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Application),
      "appliedAt",
    )),
    onError,
  );
}

// Sample listings help while developing, but must never be shown to real users.
export const devSampleInternships: Internship[] = __DEV__ ? sampleInternships : [];

/** Open internships, newest first. Only active postings are downloaded. */
export async function fetchInternships(): Promise<Internship[]> {
  const snapshot = await getDocs(query(collection(db, "internships"), where("isActive", "==", true)));
  const live = sortNewestFirst(
    snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Internship & { createdAt?: Timestamp | null }),
    "createdAt",
  );
  return live.length ? live : devSampleInternships;
}

export async function fetchInternship(id: string): Promise<Internship | null> {
  const sample = devSampleInternships.find((item) => item.id === id);
  if (sample) return sample;
  const snapshot = await getDoc(doc(db, "internships", id));
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as Internship) : null;
}

export async function fetchApplication(id: string): Promise<Record<string, any> | null> {
  const snapshot = await getDoc(doc(db, "applications", id));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function fetchCurrentProfile(): Promise<Record<string, any> | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const snapshot = await getDoc(doc(db, "users", user.uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function updateCurrentProfile(values: {
  fullName: string;
  school?: string;
  course?: string;
  phoneNumber?: string;
}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in again.");
  // Save trimmed values so stray spaces don't end up in names and greetings.
  const cleaned = {
    fullName: values.fullName.trim(),
    school: values.school?.trim() ?? "",
    course: values.course?.trim() ?? "",
    phoneNumber: values.phoneNumber?.trim() ?? "",
  };
  const profileStrength = Object.values(cleaned).filter(Boolean).length * 25;

  await updateDoc(doc(db, "users", user.uid), {
    ...cleaned,
    profileStrength,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchSavedInternships(): Promise<Internship[]> {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to view saved internships.");
  const profile = await getDoc(doc(db, "users", user.uid));
  if (!profile.exists()) return [];
  const ids = (profile.data().savedInternships || []) as string[];
  const items = await Promise.all(ids.map((id) => fetchInternship(id)));
  return items.filter((item): item is Internship => item !== null);
}

export async function fetchEmployerInternships(): Promise<Internship[]> {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to continue.");
  const snapshot = await getDocs(query(
    collection(db, "internships"),
    where("employerId", "==", user.uid),
  ));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Internship));
}

export async function fetchEmployerApplications(): Promise<Application[]> {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to continue.");
  const snapshot = await getDocs(query(
    collection(db, "applications"),
    where("employerId", "==", user.uid),
  ));
  return sortNewestFirst(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Application), "appliedAt");
}

export async function fetchStudentApplications(): Promise<Application[]> {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to continue.");
  const snapshot = await getDocs(query(
    collection(db, "applications"),
    where("studentId", "==", user.uid),
  ));
  return sortNewestFirst(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Application), "appliedAt");
}
