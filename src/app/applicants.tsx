import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { EmptyState, Heading, Page, StatusBadge, palette } from "@/components/internlink-ui";
import { useEmployerData } from "@/hooks/use-employer-data";
import { ALL_STATUSES, normalizeStatus, statusLabel, type ApplicationStatus } from "@/lib/application-status";
import { toMillis } from "@/lib/internship-service";

type Filter = "all" | ApplicationStatus;

export default function ApplicantsScreen() {
  // Optional: opened from a specific job, or from the "to review" card on the dashboard.
  const { jobId, title, status: initialStatus } = useLocalSearchParams<{ jobId?: string; title?: string; status?: string }>();
  const [filter, setFilter] = useState<Filter>(
    initialStatus && (ALL_STATUSES as string[]).includes(initialStatus) ? (initialStatus as ApplicationStatus) : "all",
  );
  const { status, applications } = useEmployerData();

  // Every applicant is kept, whatever their status; the chips only narrow the view.
  const forJob = jobId ? applications.filter((application) => application.jobId === jobId) : applications;
  const counts = new Map<Filter, number>([["all", forJob.length]]);
  for (const option of ALL_STATUSES) {
    counts.set(option, forJob.filter((application) => normalizeStatus(application.status) === option).length);
  }
  const visible = filter === "all" ? forJob : forJob.filter((application) => normalizeStatus(application.status) === filter);
  const filters: Filter[] = ["all", ...ALL_STATUSES];

  return <Page>
    <Heading
      title="Applicants"
      subtitle={title ? `Applications for ${title}` : "Everyone who applied to your internship postings."}
      back
      onBack={() => router.back()}
    />

    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {filters.map((option) => {
        const selected = filter === option;
        const label = option === "all" ? "All" : statusLabel(option);
        return (
          <TouchableOpacity
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${label}, ${counts.get(option) ?? 0}`}
            onPress={() => setFilter(option)}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20, backgroundColor: selected ? palette.navy : palette.pale }}
          >
            <Text style={{ color: selected ? palette.white : palette.navy, fontSize: 12, fontWeight: "700" }}>{label}</Text>
            <Text style={{ color: selected ? palette.white : palette.muted, fontSize: 12, fontWeight: "700" }}>{counts.get(option) ?? 0}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>

    {status === "loading" ? <Text style={{ color: palette.muted }}>Loading applicants...</Text> : null}
    {status === "signed-out" ? <Text style={{ color: palette.muted }}>Sign in with an employer account to view applicants.</Text> : null}
    {status === "error" ? <Text style={{ color: palette.muted }}>Unable to load applicants. Check your connection and try again.</Text> : null}

    {visible.map((item) => (
      <TouchableOpacity
        key={item.id}
        accessibilityRole="button"
        onPress={() => router.push({ pathname: "/applicant-details", params: { id: item.id } } as any)}
        style={{ borderWidth: 1, borderColor: palette.border, borderRadius: 12, padding: 14, gap: 6 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <Text style={{ color: palette.ink, fontWeight: "800", flex: 1 }}>{item.fullLegalName || "Applicant"}</Text>
          <StatusBadge status={item.status} />
        </View>
        {!jobId && item.jobTitle ? <Text style={{ color: palette.navy, fontSize: 12, fontWeight: "700" }}>{item.jobTitle}</Text> : null}
        <Text style={{ color: palette.muted, fontSize: 12 }}>{item.contactEmail || "No email"} • {item.course || "Course not provided"}</Text>
        {toMillis(item.appliedAt) ? (
          <Text style={{ color: palette.muted, fontSize: 11 }}>Applied {new Date(toMillis(item.appliedAt)).toLocaleDateString()}</Text>
        ) : null}
      </TouchableOpacity>
    ))}

    {status === "ready" && visible.length === 0 ? (
      <EmptyState
        title={filter === "all" ? "No applicants yet" : `No ${statusLabel(filter).toLowerCase()} applicants`}
        description={filter === "all"
          ? (jobId ? "No one has applied to this internship yet." : "Applications submitted to your postings will appear here.")
          : "Choose another filter to see the rest of your applicants."}
      />
    ) : null}
  </Page>;
}
