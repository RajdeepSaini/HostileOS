import { useMemo, useState } from "react";
import { Win11Button } from "../win11/Button";
import { TextField } from "../win11/Field";
import { Win11Window } from "../win11/Window";
import { PersonGlyph, UacShieldIcon } from "../icons";
import { cn } from "../../utils/cn";

interface Props {
  onExit: () => void;
  /** "Try another way" → straight to the reset-password view. */
  onTryAnotherWay: () => void;
}

interface EasyQuestion {
  prompt: string;
  answer: number;
  hint: string;
}

const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

function buildQuestions(): EasyQuestion[] {
  const a = randInt(4, 19);
  const b = randInt(2, 9);
  const c = randInt(12, 29);
  const d = randInt(2, 9);
  const e = randInt(3, 9);
  const f = randInt(2, 9);
  return [
    { prompt: `What is ${a} + ${b}?`, answer: a + b, hint: "Addition. You have done this before." },
    { prompt: `What is ${c} − ${d}?`, answer: c - d, hint: "Subtraction. Mind the sign." },
    { prompt: `If x + ${f} = ${e + f}, what is x?`, answer: e, hint: "Basic algebra. x is hiding." },
    { prompt: `What is ${e} × ${f}?`, answer: e * f, hint: "Multiplication. Tables two through nine." },
  ];
}

/** Question five. Intentionally unwinnable. */
const MATH_WALL = [
  "∮_ℂ e^(z²) dz = 2πi · Σₙ₌₀^∞ [ (−1)ⁿ / Γ(n+½) ] · √π",
  "∂²ψ/∂t² + ∇²ψ + μ²ψ = 0 ,   ψ(x, 0) = ψ(x, T) = 0",
  "limₙ→∞ (1 + 1/n)ⁿ = e ≈ 2.718281828…   ∧   e < ⌈ℵ₀⌉ ≥ ℵ₀",
  "∀x ∈ ℝ⁺ : ∫₀^∞ e^(−x²) dx = √π ⁄ 2",
  "⎡ a  b ⎤ ⎡1 0⎤    c ⎤      A‖_F² = tr(AᵀA)  ∧  A⁻¹BC ≥ λ₁‖M‖²",
  "⎣ b  c ⎦ · ⎣0 1⎦ =  d ⎦      Σ_{k∈ℤ} ∫_{−∞}^{∞} |Ψ(k, x, t)|² dk ≥ 0",
  "∇ × (∇ × F) = ∇(∇·F) − ∇²F ,  det(J − λI) = 0 ,  ζ(s) = Σ n⁻ˢ",
];

const STEPS = ["Identity", "Security questions", "Recovery"];

export function MathQuiz({ onExit, onTryAnotherWay }: Props) {
  const questions = useMemo(buildQuestions, []);
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [wallBroken, setWallBroken] = useState(false);

  const isFinal = step >= questions.length;

  const submitEasy = () => {
    const q = questions[step];
    const parsed = Number(value.trim());
    if (!value.trim()) {
      setError("Please enter an answer.");
      return;
    }
    if (!Number.isFinite(parsed) || parsed !== q.answer) {
      setError(`That's not right. ${q.hint}`);
      setValue("");
      return;
    }
    setError(null);
    setValue("");
    setStep((s) => s + 1);
  };

  const submitFinal = () => {
    // Whatever you type. Wrong.
    setValue("");
    setWallBroken(true);
    setError("Incorrect. We checked the maths twice, and once with a small dog.");
  };

  const goBack = () => {
    if (isFinal) {
      setStep(questions.length - 1);
      setWallBroken(false);
    } else if (step === 0) {
      onExit();
      return;
    } else {
      setStep((s) => s - 1);
    }
    setValue("");
    setError(null);
  };

  return (
    <Win11Window
      title="Recover your account — HostileOS"
      icon={<UacShieldIcon className="h-4 w-4" />}
      onClose={onExit}
      width={720}
      bodyClassName="flex flex-col sm:flex-row"
      footer={
        <>
          <Win11Button onClick={goBack}>Back</Win11Button>
          {isFinal ? (
            <>
              {wallBroken && (
                <Win11Button onClick={onTryAnotherWay} className="min-w-0">
                  Try another way
                </Win11Button>
              )}
              <Win11Button variant="accent" onClick={submitFinal}>
                Verify
              </Win11Button>
            </>
          ) : (
            <Win11Button variant="accent" onClick={submitEasy}>
              Next
            </Win11Button>
          )}
        </>
      }
    >
      {/* Settings-style nav pane */}
      <nav className="shrink-0 border-b border-black/[0.06] px-4 py-4 sm:w-[212px] sm:border-b-0 sm:border-r">
        <div className="flex items-center gap-3 px-1">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/10">
            <PersonGlyph className="h-6 w-6 text-black/60" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold leading-4">HostileOS User</span>
            <span className="block truncate text-[11px] leading-4 text-black/55">Local account</span>
          </span>
        </div>

        <ol className="mt-5 space-y-0.5">
          {STEPS.map((label, i) => {
            const state = i === 0 ? "done" : i === 1 ? "current" : "todo";
            return (
              <li
                key={label}
                className={cn(
                  "relative flex items-center gap-3 rounded-[4px] px-3 py-2 text-[13px] leading-5",
                  state === "current" && "bg-black/[0.055] font-semibold",
                  state === "todo" && "text-black/45",
                )}
              >
                {state === "current" && (
                  <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[#005FB8]" />
                )}
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px]",
                    state === "done" && "bg-[#0F7B0F] text-white",
                    state === "current" && "bg-[#005FB8] text-white",
                    state === "todo" && "border border-black/25",
                  )}
                >
                  {state === "done" ? "✓" : i + 1}
                </span>
                {label}
              </li>
            );
          })}
        </ol>

        <p className="mt-5 px-3 text-[11px] leading-4 text-black/45">
          Verification is required because we do not believe you.
        </p>
      </nav>

      {/* Content pane */}
      <div className="min-w-0 flex-1 px-6 py-6 sm:px-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-[20px] font-semibold leading-7">
            {isFinal ? "One more question" : "Security questions"}
          </h2>
          <span className="shrink-0 text-[12px] tabular-nums text-black/50">
            Question {Math.min(step + 1, 5)} of 5
          </span>
        </div>

        {/* progress */}
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={cn(
                "h-[3px] flex-1 rounded-full transition-colors duration-300",
                i < step ? "bg-[#0F7B0F]" : i === step ? "bg-[#005FB8]" : "bg-black/12",
              )}
            />
          ))}
        </div>

        <p className="mt-4 text-[14px] leading-5 text-black/60">
          {isFinal
            ? "For your security, evaluate the following. Show your working on a separate sheet of paper that we will not read."
            : "Answer the questions below to verify your identity. They get harder. That is the point."}
        </p>

        {!isFinal ? (
          <div className="mt-5">
            <div
              data-testid="quiz-question"
              className="rounded-[4px] border border-black/[0.06] bg-white/80 px-4 py-4 font-display text-[22px] font-semibold leading-8"
            >
              {questions[step].prompt}
            </div>
            <div className="mt-4">
              <TextField
                value={value}
                onChange={(v) => {
                  setValue(v);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitEasy();
                }}
                error={error}
                inputMode="numeric"
                placeholder="Your answer"
                aria-label={`Answer to question ${step + 1}`}
                hint="Numbers only. We are not animals."
                autoFocus
              />
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <div className="overflow-hidden rounded-[4px] border border-black/10 bg-white/80">
              <div className="flex items-center justify-between border-b border-black/[0.07] bg-black/[0.025] px-4 py-2 text-[11px] uppercase tracking-wide text-black/50">
                <span>Question 5</span>
                <span>Advanced verification</span>
              </div>
              <div className="max-h-[184px] overflow-y-auto px-4 py-3 font-serif text-[13.5px] leading-[1.8] text-black/80">
                {MATH_WALL.map((line) => (
                  <p key={line} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {line}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <TextField
                value={value}
                onChange={(v) => {
                  setValue(v);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitFinal();
                }}
                error={error}
                placeholder="Final answer"
                aria-label="Answer to question 5"
                hint="Partial credit is not available in this build of HostileOS."
                autoFocus
              />
            </div>

            {wallBroken && (
              <div className="mt-5 flex animate-rise-in items-start gap-3 rounded-[4px] border border-[#9D5D00]/25 bg-[#FFF4CE] px-4 py-3">
                <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#9D5D00]">
                  <path
                    d="M10 2.4 18.4 17H1.6L10 2.4Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                  <path d="M10 7.6v4.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="10" cy="14.3" r="0.85" fill="currentColor" />
                </svg>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-5">We can't verify you this way</p>
                  <p className="mt-0.5 text-[13px] leading-5 text-black/65">
                    There is no other question. There is only another way.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Win11Window>
  );
}
