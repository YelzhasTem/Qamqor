import { FeedView } from "@/components/volunteer/feed-view";
import { getManagedProjects } from "@/lib/queries/staff";
import { getFeedPage, getMembershipCount, getMyApplications, upcomingApproved, type FeedScope } from "@/lib/queries/volunteer";
import type { Profile } from "@/types/app";

/** Server half of the volunteer feed (/dashboard). */
export async function VolunteerFeedPage({ profile, scope }: { profile: Profile; scope: FeedScope }) {
  const [page, membershipCount, applications, managed] = await Promise.all([
    getFeedPage(scope),
    getMembershipCount(profile.id),
    getMyApplications(profile.id),
    getManagedProjects(),
  ]);
  const [next] = upcomingApproved(applications);
  // Projects this volunteer coordinates that have not ended, nearest first.
  const now = Date.now();
  const coordinated = managed.filter((project) =>
    project.access === "project" && (project.status === "published" || project.status === "draft") && new Date(project.end_date).getTime() > now);

  return (
    <FeedView
      key={scope}
      scope={scope}
      initialItems={page.items}
      initialHasMore={page.hasMore}
      membershipCount={membershipCount}
      nextEvent={next ? { applicationId: next.id, title: next.project.title, startDate: next.project.startDate } : null}
      coordinating={coordinated.length
        ? { title: coordinated[0].title, startDate: coordinated[0].start_date, pending: coordinated.reduce((sum, project) => sum + project.counts.pending, 0) }
        : null}
      profile={{ fullName: profile.full_name, avatarUrl: profile.avatar_url }}
    />
  );
}
