import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveToken, readAnswers } from "@/lib/portal";
import { getIntake, getCheckpointStates, readArtifact } from "@/lib/pipeline";
import { PortalCard, PortalHeading } from "@/components/portal-ui";

export const dynamic = "force-dynamic";

export default function PortalHome({ params }: { params: { token: string } }) {
  const slug = resolveToken(params.token);
  if (!slug) notFound();

  const name = getIntake(slug)?.name ?? "there";
  const answers = readAnswers(slug);
  const briefReady = !!readArtifact(slug, "06-build-brief.json").json;
  const bDecision = getCheckpointStates(slug).find((c) => c.checkpoint === "B" && c.status !== "not-approved");

  const tasks = [
    {
      href: `/portal/${params.token}/questionnaire`,
      title: "Onboarding questionnaire",
      desc: answers ? "Submitted — thank you. You can review or update your answers." : "A few questions to help us understand your goals.",
      done: !!answers,
      available: true,
    },
    {
      href: `/portal/${params.token}/brief`,
      title: "Review your website plan",
      desc: !briefReady
        ? "We're still preparing this — we'll let you know when it's ready."
        : bDecision?.status === "approved"
        ? "Approved — thank you! Your build is underway."
        : bDecision?.status === "changes-requested"
        ? "Changes requested — we're on it."
        : "Your design direction and page-by-page plan are ready for your approval.",
      done: bDecision?.status === "approved",
      available: briefReady,
    },
  ];

  return (
    <div>
      <PortalHeading
        eyebrow="Your project"
        title={`Welcome, ${name}`}
        intro="This is your private space to work with us on your new website. Here's what needs your attention."
      />
      <div className="space-y-4">
        {tasks.map((t) => (
          <PortalCard key={t.href}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  {t.done && <span className="text-[#3d8a52]">✓</span>}
                  {t.title}
                </h2>
                <p className="mt-1 text-sm text-[#5f594f]">{t.desc}</p>
              </div>
            </div>
            {t.available ? (
              <Link
                href={t.href}
                className="mt-4 inline-block rounded-xl bg-[#3d5a47] px-5 py-2.5 text-sm font-medium text-white transition hover:brightness-110"
              >
                {t.done ? "View" : "Open"}
              </Link>
            ) : (
              <span className="mt-4 inline-block rounded-xl bg-[#efece6] px-5 py-2.5 text-sm text-[#9a948b]">Coming soon</span>
            )}
          </PortalCard>
        ))}
      </div>
    </div>
  );
}
