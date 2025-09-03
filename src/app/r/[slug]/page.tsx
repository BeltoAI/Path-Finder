import { redirect } from "next/navigation";
export default function ShareRedirect({ params }: { params: { slug: string } }) {
  const topic = decodeURIComponent(params.slug.replace(/-/g, " "));
  redirect(`/?q=${encodeURIComponent(topic)}`);
}
