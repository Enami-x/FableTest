import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveToken, readAnswers } from "@/lib/portal";
import { readArtifact } from "@/lib/pipeline";
import { PortalHeading, PortalNotice } from "@/components/portal-ui";
import { QuestionnaireForm } from "@/components/QuestionnaireForm";

export const dynamic = "force-dynamic";

export default function QuestionnairePage({ params }: { params: { token: string } }) {
  const slug = resolveToken(params.token);
  if (!slug) notFound();

  const q = readArtifact(slug, "02-questionnaire.json").json;
  const prior = readAnswers(slug);

  return (
    <div>
      <Link href={`/portal/${params.token}`} className="text-sm text-[#8a8378] hover:underline">← Back</Link>
      <div className="mt-4">
        <PortalHeading
          eyebrow="Step 1"
          title="A few questions about your business"
          intro="Your answers shape the direction of your site. There are no wrong answers — write as much or as little as feels right."
        />
      </div>
      {!q ? (
        <PortalNotice tone="warn">Your questionnaire isn&apos;t ready yet. Please check back shortly.</PortalNotice>
      ) : (
        <>
          {prior && (
            <div className="mb-6">
              <PortalNotice tone="success">You&apos;ve already submitted these. Feel free to update your answers and send again.</PortalNotice>
            </div>
          )}
          <QuestionnaireForm slug={slug} questions={q.questions ?? []} prior={prior?.answers ?? []} />
        </>
      )}
    </div>
  );
}
