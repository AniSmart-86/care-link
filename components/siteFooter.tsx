import Link from "next/link";
import { HeartPulse, Mail } from "lucide-react";

const linkClass =
  "text-sm text-muted-foreground transition-colors hover:text-emerald-400";

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-emerald-900/40 bg-muted/20">
      <div className="container mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-2 text-lg font-bold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-400">
              <HeartPulse className="h-5 w-5" />
            </span>
            NdụLinka
          </Link>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Connecting people with health information and online consultations with independent healthcare professionals.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Explore</h2>
          <Link href="/about" className={`block ${linkClass}`}>About us</Link>
          <Link href="/doctors" className={`block ${linkClass}`}>Find a doctor</Link>
          <Link href="/contact" className={`block ${linkClass}`}>Contact us</Link>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Policies</h2>
          <Link href="/terms#patients" className={`block ${linkClass}`}>Patient terms</Link>
          <Link href="/terms#doctors" className={`block ${linkClass}`}>Doctor terms</Link>
          <Link href="/refund-policy" className={`block ${linkClass}`}>Refund policy</Link>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Get in touch</h2>
          <a href="mailto:support@ndulinka.com" className={`inline-flex items-center gap-2 ${linkClass}`}>
            <Mail className="h-4 w-4 text-emerald-400" />
            support@ndulinka.com
          </a>
          <p className="text-xs leading-relaxed text-muted-foreground">
            For emergencies, contact your local emergency services. This platform is not an emergency service.
          </p>
        </div>
      </div>

      <div className="border-t border-emerald-950/50">
        <div className="container mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} NdụLinka. All rights reserved.</p>
          <p>Healthcare information and consultations are not a substitute for emergency care.</p>
        </div>
      </div>
    </footer>
  );
}
