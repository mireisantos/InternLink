import { useEffect, useState } from "react";
import type { Timestamp } from "firebase/firestore";
import {
  currentUser,
  subscribeEmployerApplications,
  subscribeEmployerInternships,
  type Application,
} from "@/lib/internship-service";
import { isAwaitingReview } from "@/lib/application-status";
import type { Internship } from "@/lib/sample-internships";

export type EmployerPosting = Internship & { createdAt?: Timestamp | null };

/** Number of applications per posting, and how many of those still await review. */
export function applicationCountsByJob(applications: Application[]) {
  const counts = new Map<string, { total: number; toReview: number }>();
  for (const application of applications) {
    if (!application.jobId) continue;
    const entry = counts.get(application.jobId) ?? { total: 0, toReview: 0 };
    entry.total += 1;
    if (isAwaitingReview(application.status)) entry.toReview += 1;
    counts.set(application.jobId, entry);
  }
  return counts;
}

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

type EmployerData = {
  status: "loading" | "ready" | "signed-out" | "error";
  internships: EmployerPosting[];
  applications: Application[];
};

/**
 * Live postings and applications for the signed-in employer. Counts update the
 * moment an application arrives or its status changes, on any screen using this.
 */
export function useEmployerData(): EmployerData {
  const [data, setData] = useState<EmployerData>(() => ({
    status: currentUser() ? "loading" : "signed-out",
    internships: [],
    applications: [],
  }));

  useEffect(() => {
    const user = currentUser();
    if (!user) return;
    let haveInternships = false;
    let haveApplications = false;
    const onError = () => setData((current) => ({ ...current, status: "error" }));

    const stopInternships = subscribeEmployerInternships(user.uid, (internships) => {
      haveInternships = true;
      setData((current) => ({ ...current, internships, status: haveApplications ? "ready" : current.status }));
    }, onError);
    const stopApplications = subscribeEmployerApplications(user.uid, (applications) => {
      haveApplications = true;
      setData((current) => ({ ...current, applications, status: haveInternships ? "ready" : current.status }));
    }, onError);

    return () => {
      stopInternships();
      stopApplications();
    };
  }, []);

  return data;
}
