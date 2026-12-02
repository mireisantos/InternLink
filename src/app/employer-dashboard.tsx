import { router } from "expo-router";
import { ChevronRight, MessageCircle, Settings } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { EmptyState, Heading, Page, PrimaryButton, palette } from "@/components/internlink-ui";
import { PostingCard } from "@/components/posting-card";
import { useEmailVerified, VerifyEmailBanner } from "@/components/verify-email-banner";
import { applicationCountsByJob, plural, useEmployerData } from "@/hooks/use-employer-data";
import { isAwaitingReview } from "@/lib/application-status";

// How many postings to show on the dashboard; the rest are under "See all".
const RECENT_POSTINGS = 3;

export default function EmployerDashboardScreen() {
  const { status, internships, applications } = useEmployerData();
  const [emailVerified, setEmailVerified] = useEmailVerified();
  const loading = status === "loading";
  const toReview = applications.filter((application) => isAwaitingReview(application.status)).length;
  const activePostings = internships.filter((job) => job.isActive !== false).length;
  const countsByJob = applicationCountsByJob(applications);

  return <Page>
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14 }}>
      <View style={{ flex: 1 }}>
        <Heading title="Employer Dashboard" subtitle="Manage your internship opportunities and applicants." />
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Messages" hitSlop={10} onPress={() => router.push("/inbox" as any)}>
        <MessageCircle size={22} color={palette.navy} />
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10} onPress={() => router.push("/settings" as any)}>
        <Settings size={22} color={palette.navy} />
      </TouchableOpacity>
    </View>

    {status === "signed-out" || status === "error" ? (
      <Text style={{ color: palette.muted, fontSize: 12 }}>
        {status === "error" ? "Unable to load your workspace. Check your connection and try again." : "Sign in with an employer account to access these tools."}
      </Text>
    ) : null}

    <View style={{ flexDirection: "row", gap: 10 }}>
      <StatCard
        value={loading ? "–" : String(internships.length)}
        label="Posted internships"
        caption={loading ? "Loading..." : `${activePostings} active`}
        onPress={() => router.push("/employer-postings" as any)}
      />
      <StatCard
        value={loading ? "–" : String(toReview)}
        label="Applications to review"
        caption={loading ? "Loading..." : `${applications.length} received in total`}
        onPress={() => router.push({ pathname: "/applicants", params: { status: "pending" } } as any)}
      />
    </View>

    {status !== "signed-out" ? <VerifyEmailBanner verified={emailVerified} onVerified={() => setEmailVerified(true)} /> : null}

    <PrimaryButton title="Post an Internship" onPress={() => router.push("/post-internship" as any)} disabled={!emailVerified} />

    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Text style={{ color: palette.ink, fontSize: 16, fontWeight: "800" }}>Your Job Postings</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/applicants" as any)} hitSlop={8}>
        <Text style={{ color: palette.navy, fontWeight: "700", fontSize: 12 }}>View all applicants</Text>
      </TouchableOpacity>
    </View>

    {internships.slice(0, RECENT_POSTINGS).map((job) => <PostingCard key={job.id} job={job} counts={countsByJob.get(job.id)} />)}

    {internships.length > RECENT_POSTINGS ? (
      <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/employer-postings" as any)} style={{ alignSelf: "center", padding: 6 }}>
        <Text style={{ color: palette.navy, fontWeight: "800", fontSize: 13 }}>See all {plural(internships.length, "posting")}</Text>
      </TouchableOpacity>
    ) : null}

    {status === "ready" && internships.length === 0 ? (
      <EmptyState title="No postings yet" description="Post your first internship to start receiving applications." />
    ) : null}
  </Page>;
}

function StatCard({ value, label, caption, onPress }: { value: string; label: string; caption: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}. ${caption}`}
      onPress={onPress}
      style={{ flex: 1, backgroundColor: palette.pale, padding: 15, borderRadius: 12, gap: 3 }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: palette.navy, fontSize: 23, fontWeight: "900" }}>{value}</Text>
        <ChevronRight size={16} color={palette.navy} />
      </View>
      <Text style={{ color: palette.ink, fontSize: 12, fontWeight: "700" }}>{label}</Text>
      <Text style={{ color: palette.muted, fontSize: 11 }}>{caption}</Text>
    </TouchableOpacity>
  );
}
