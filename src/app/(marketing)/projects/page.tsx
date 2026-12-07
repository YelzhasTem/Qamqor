import { permanentRedirect } from "next/navigation";

/** The old public catalog is gone; projects live in the app feed. /projects/[id] stays. */
export default function ProjectsPage() {
  permanentRedirect("/");
}
