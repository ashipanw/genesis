import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-surface-muted mt-24">
      <div className="container-page py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <p className="font-display text-lg font-bold mb-3">
            Genesis<span className="brand-gradient-text">.</span>
          </p>
          <p className="text-sm text-text-muted">
            Coaching for UPSC, Banking, SSC and skill-development exams — built around mentorship and measurable results.
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3">Explore</p>
          <ul className="space-y-2 text-sm text-text-muted">
            <li><Link href="/courses" className="hover:text-foreground">Courses</Link></li>
            <li><Link href="/about" className="hover:text-foreground">About Genesis</Link></li>
            <li><Link href="/blog" className="hover:text-foreground">Blog</Link></li>
            <li><Link href="/contact" className="hover:text-foreground">Contact</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3">Account</p>
          <ul className="space-y-2 text-sm text-text-muted">
            <li><Link href="/login" className="hover:text-foreground">Student login</Link></li>
            <li><Link href="/register" className="hover:text-foreground">Create account</Link></li>
            <li><Link href="/dashboard" className="hover:text-foreground">Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3">Reach us</p>
          <ul className="space-y-3 text-sm text-text-muted">
            <li className="flex items-center gap-2"><MapPin size={16} /> 12 MG Road, Bengaluru</li>
            <li className="flex items-center gap-2"><Phone size={16} /> +91 98765 43210</li>
            <li className="flex items-center gap-2"><Mail size={16} /> hello@genesiscoaching.example</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border-subtle py-5 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} Genesis Coaching Institute. All rights reserved.
      </div>
    </footer>
  );
}
