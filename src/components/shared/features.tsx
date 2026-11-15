import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, KeyRound, Timer, EyeOff, FileX2, Fingerprint } from "lucide-react";

const FEATURES = [
  {
    icon: KeyRound,
    title: "AES-256-GCM Encryption",
    description: "Files are encrypted in your browser before upload using AES-256-GCM. The key never leaves your device — only the person with the link can decrypt it.",
  },
  {
    icon: Timer,
    title: "Automatic Expiration",
    description: "Media becomes inaccessible the moment its timer runs out — even before physical deletion completes.",
  },
  {
    icon: Fingerprint,
    title: "Unpredictable Share Links",
    description: "Every link uses a cryptographically random token. No sequential IDs. No guessable URLs.",
  },
  {
    icon: ShieldCheck,
    title: "SHA-256 Integrity Checks",
    description: "Every file is hashed on upload. Tampered or corrupted files are rejected on access.",
  },
  {
    icon: EyeOff,
    title: "Private Storage",
    description: "No public buckets. All files live in private storage and are only accessible via signed, time-limited URLs.",
  },
  {
    icon: FileX2,
    title: "Minimal Data Retention",
    description: "We store only what's needed to serve your file. No analytics on your content. No permanent copies.",
  },
];

export function Features() {
  return (
    <section id="features" className="bg-gray-50 py-24">
      <div className="mx-auto max-w-5xl px-4">
        <div className="mb-14 text-center">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">Built for privacy. Not as an afterthought.</h2>
          <p className="mt-4 text-base text-gray-500 sm:text-lg">
            Every layer of QuickImg is designed to keep your media private and temporary.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} className="border-gray-200 bg-white shadow-none hover:shadow-md hover:shadow-blue-50 transition-shadow">
              <CardContent className="p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                  <f.icon className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="mb-2 font-semibold text-gray-900">{f.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{f.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
