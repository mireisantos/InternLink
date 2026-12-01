// Shared labels and colours for application statuses, used by both the
// employer screens (applicants, applicant details) and the student screens.

export type ApplicationStatus = "pending" | "under review" | "interview" | "accepted" | "rejected";

/** Statuses an employer can set. Anything other than "pending" counts as reviewed. */
export const REVIEW_STATUSES = ["under review", "interview", "accepted", "rejected"] as const;

export const ALL_STATUSES: ApplicationStatus[] = ["pending", ...REVIEW_STATUSES];

export function normalizeStatus(value: unknown): ApplicationStatus {
  const status = String(value ?? "").trim().toLowerCase();
  return (ALL_STATUSES as string[]).includes(status) ? (status as ApplicationStatus) : "pending";
}

export function isAwaitingReview(value: unknown) {
  return normalizeStatus(value) === "pending";
}

const LABELS: Record<ApplicationStatus, string> = {
  pending: "To review",
  "under review": "Under review",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
};

/** Label shown to employers ("To review") and students ("Submitted") for a pending application. */
export function statusLabel(value: unknown, audience: "employer" | "student" = "employer") {
  const status = normalizeStatus(value);
  if (status === "pending" && audience === "student") return "Submitted";
  return LABELS[status];
}

// `strong` is used for filled (selected) buttons with white text, and for text on
// the matching `soft` background. All pairs have at least 4.5:1 contrast.
export const STATUS_COLORS: Record<ApplicationStatus, { strong: string; soft: string }> = {
  pending: { strong: "#475569", soft: "#EEF2F7" },
  "under review": { strong: "#A15C07", soft: "#FFF4DB" },
  interview: { strong: "#2459C4", soft: "#E6EEFC" },
  accepted: { strong: "#137450", soft: "#E3F5EC" },
  rejected: { strong: "#B03A3A", soft: "#FBE7E7" },
};

export function statusColors(value: unknown) {
  return STATUS_COLORS[normalizeStatus(value)];
}
