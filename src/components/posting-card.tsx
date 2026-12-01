import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { palette } from "@/components/internlink-ui";
import { plural, type EmployerPosting } from "@/hooks/use-employer-data";

/** One of the employer's postings, with live applicant counts. Opens that posting's applicants. */
export function PostingCard({ job, counts }: { job: EmployerPosting; counts?: { total: number; toReview: number } }) {
  const total = counts?.total ?? 0;
  const toReview = counts?.toReview ?? 0;
  const active = job.isActive !== false;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${job.title}. ${plural(total, "applicant")}, ${toReview} to review.`}
      onPress={() => router.push({ pathname: "/applicants", params: { jobId: job.id, title: job.title } } as any)}
      style={{ borderWidth: 1, borderColor: palette.border, borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", gap: 10 }}
    >
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={{ color: palette.ink, fontWeight: "800" }}>{job.title}</Text>
        <Text style={{ color: palette.muted, fontSize: 12 }}>{[job.location, active ? "Active" : "Closed"].filter(Boolean).join(" • ")}</Text>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <Text style={{ color: palette.navy, fontSize: 12, fontWeight: "700" }}>{plural(total, "applicant")}</Text>
          {toReview > 0 ? (
            <View style={{ backgroundColor: palette.pale, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ color: palette.navy, fontSize: 11, fontWeight: "800" }}>{toReview} to review</Text>
            </View>
          ) : null}
        </View>
      </View>
      <ChevronRight size={18} color={palette.muted} />
    </TouchableOpacity>
  );
}
