import { router } from "expo-router";
import { Text } from "react-native";
import { EmptyState, Heading, Page, PrimaryButton, palette } from "@/components/internlink-ui";
import { PostingCard } from "@/components/posting-card";
import { applicationCountsByJob, plural, useEmployerData } from "@/hooks/use-employer-data";

export default function EmployerPostingsScreen() {
  const { status, internships, applications } = useEmployerData();
  const countsByJob = applicationCountsByJob(applications);
  const active = internships.filter((job) => job.isActive !== false).length;

  return <Page>
    <Heading
      title="Your Internships"
      subtitle={status === "ready" ? `${plural(internships.length, "posting")} • ${active} active` : "All internships you have posted."}
      back
      onBack={() => router.back()}
    />
    {status === "loading" ? <Text style={{ color: palette.muted }}>Loading your postings...</Text> : null}
    {status === "signed-out" ? <Text style={{ color: palette.muted }}>Sign in with an employer account to view your postings.</Text> : null}
    {status === "error" ? <Text style={{ color: palette.muted }}>Unable to load your postings. Check your connection and try again.</Text> : null}

    {internships.map((job) => <PostingCard key={job.id} job={job} counts={countsByJob.get(job.id)} />)}

    {status === "ready" && internships.length === 0 ? (
      <EmptyState title="No postings yet" description="Post your first internship to start receiving applications." />
    ) : null}
    {status === "ready" ? <PrimaryButton title="Post an Internship" onPress={() => router.push("/post-internship" as any)} /> : null}
  </Page>;
}
