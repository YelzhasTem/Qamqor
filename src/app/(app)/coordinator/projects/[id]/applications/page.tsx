import { redirect } from "next/navigation";

/** Old link: the applications screen with this project selected. */
export default async function ProjectApplicationsRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/coordinator/applications?project=${encodeURIComponent(id)}`);
}
