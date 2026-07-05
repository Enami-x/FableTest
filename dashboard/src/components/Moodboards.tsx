import { TokenSwatches } from "./renderers";
import { Chip, Empty } from "./ui";

// Side-by-side display of the 3–4 generated mood board options for internal
// reference. The final selection is recorded in 05-selected-direction.json; this
// view highlights which option was chosen.
export function Moodboards({ boards, selectedOption }: { boards: any[]; selectedOption?: number }) {
  if (boards.length === 0) return <Empty>No mood boards generated yet (Stage 5 skill).</Empty>;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {boards.map((b) => {
        const chosen = b.option === selectedOption;
        return (
          <div
            key={b.option}
            className={`rounded-xl border p-4 ${chosen ? "border-good/50 bg-good/5" : "border-edge bg-panel"}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-semibold">
                Option {b.option}: {b.label}
              </h4>
              {chosen && <Chip tone="accent">selected</Chip>}
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {(b.tone_words ?? []).map((t: string) => <Chip key={t}>{t}</Chip>)}
            </div>
            {b.rationale && <p className="mb-3 text-sm text-muted">{b.rationale}</p>}
            {b.tokens && <TokenSwatches tokens={b.tokens} />}
          </div>
        );
      })}
    </div>
  );
}
