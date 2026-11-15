import { UploadCloud, Timer, Link2, Trash2 } from "lucide-react";

const STEPS = [
  {
    icon: UploadCloud,
    step: "01",
    title: "Upload or record",
    description: "Drop an image or audio file, or record a voice message directly in your browser. No app needed.",
  },
  {
    icon: Timer,
    step: "02",
    title: "Set expiry time",
    description: "Choose how long the media stays accessible — 1 hour, 24 hours, or up to 7 days. After that, it's gone.",
  },
  {
    icon: Link2,
    step: "03",
    title: "Share the link",
    description: "Get a unique, unpredictable link. Send it to anyone. They can view the media without creating an account.",
  },
  {
    icon: Trash2,
    step: "04",
    title: "It disappears",
    description: "When the timer runs out, the media becomes inaccessible immediately. You can also delete it manually anytime.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-24">
      <div className="mx-auto max-w-5xl px-4">
        <div className="mb-14 text-center">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">How it works</h2>
          <p className="mt-4 text-base text-gray-500 sm:text-lg">
            Private sharing in four simple steps.
          </p>
        </div>

        <div className="grid gap-8 grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.step} className="flex flex-col items-center text-center">
              <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-blue-100 bg-white shadow-sm">
                <step.icon className="h-7 w-7 text-blue-600" />
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                  {step.step}
                </span>
              </div>
              <h3 className="mb-2 font-semibold text-gray-900">{step.title}</h3>
              <p className="text-sm leading-relaxed text-gray-500">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
