import { spawn } from "node:child_process";
import { join } from "node:path";
import { REPO_ROOT } from "@/lib/pipeline";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Only these scripts are runnable from the UI. Reasoning stages (1–5, 8, 9) are
// produced by Claude Code skills and have no CLI entry point — the dashboard
// never fabricates a runner for them.
const ALLOWED: Record<string, { file: string; needsSlug: boolean }> = {
  "assemble-build-brief": { file: "assemble-build-brief.mjs", needsSlug: true },
  "build-site": { file: "build-site.mjs", needsSlug: true },
  "linkcheck": { file: "linkcheck.mjs", needsSlug: true },
  "pipeline-status": { file: "pipeline-status.mjs", needsSlug: true },
  "validate-artifact": { file: "validate-artifact.mjs", needsSlug: true },
  "validate-moodboards": { file: "validate-moodboards.mjs", needsSlug: true },
};

export async function POST(req: Request) {
  const { script, slug } = await req.json().catch(() => ({}));
  const def = ALLOWED[script as string];
  if (!def) {
    return new Response(`Unknown or non-runnable script: ${script}`, { status: 400 });
  }
  if (def.needsSlug && !/^[a-z0-9-]+$/.test(slug ?? "")) {
    return new Response("Invalid client slug", { status: 400 });
  }

  const args = [join("scripts", def.file), ...(def.needsSlug ? [slug] : [])];
  const enc = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(enc.encode(`$ node ${args.join(" ")}\n\n`));
      const child = spawn("node", args, { cwd: REPO_ROOT, env: process.env });
      const push = (buf: Buffer) => {
        try {
          controller.enqueue(enc.encode(buf.toString()));
        } catch {
          /* stream closed */
        }
      };
      child.stdout.on("data", push);
      child.stderr.on("data", push);
      child.on("error", (err) => {
        controller.enqueue(enc.encode(`\n[spawn error] ${err.message}\n`));
        controller.close();
      });
      child.on("close", (code) => {
        controller.enqueue(enc.encode(`\n[exit ${code}]\n`));
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
