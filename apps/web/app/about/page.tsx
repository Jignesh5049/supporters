import React from 'react';
import { Zap, HeartHandshake, Globe, Mail, Phone } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

export default function AboutPage() {
  return (
    <div className="space-y-6 max-w-4xl pb-12">
      {/* Brand Hero */}
      <div className="bg-gradient-to-br from-[#EEF4FF] via-card to-[#E6EFFF] border border-primary/10 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xs">
        <div className="flex justify-center">
          <BrandLogo size="lg" showWordmark={false} />
        </div>

        <h1 className="text-3xl font-semibold text-foreground tracking-tight">About Supporters</h1>
        <p className="text-xs sm:text-sm font-medium text-primary">
          Social commerce, business discovery, and direct B2B trade
        </p>

        <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed pt-1">
          Supporters is an original Indian social-business network built to bridge regional
          manufacturers, wholesalers, distributors, retailers, and service firms with direct
          visibility and zero intermediary transaction markups.
        </p>
      </div>

      {/* Mission & Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-foreground">Our Mission</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            To democratize commerce discovery across Indian industrial hubs like Ahmedabad, Surat,
            Rajkot, Vadodara, Pune, and Bengaluru—enabling micro, small, and medium businesses to
            showcase their craftsmanship without costly middleman lock-in.
          </p>
        </div>

        <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-info-soft text-primary flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-foreground">The Core Philosophy</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Commerce should feel social, transparent, and direct. When buyers see live workshop
            updates, video runs, and genuine customer testimonials inside a social feed, business
            relationships become durable and trust-driven.
          </p>
        </div>
      </div>

      {/* Platform Architecture & Specs */}
      <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-foreground pb-3 border-b border-border">
          Platform Information & Governance
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-muted-foreground">
          <div>
            <span className="font-bold text-foreground block mb-1">Architecture</span>
            <p>Built with Next.js App Router, TypeScript, and clean responsive Tailwind CSS.</p>
          </div>
          <div>
            <span className="font-bold text-foreground block mb-1">Version</span>
            <p className="font-mono text-primary">v2.4.0 (Production Stable)</p>
          </div>
          <div>
            <span className="font-bold text-foreground block mb-1">Headquarters</span>
            <p>Naroda GIDC Tech Park, Ahmedabad, Gujarat 382330</p>
          </div>
        </div>

        <div className="pt-4 border-t border-border flex flex-wrap gap-4 text-xs">
          <a
            href="mailto:hello@supporters.in"
            className="flex items-center gap-1.5 text-primary font-semibold hover:underline"
          >
            <Mail className="w-4 h-4" />
            <span>hello@supporters.in</span>
          </a>
          <a
            href="tel:+919825014890"
            className="flex items-center gap-1.5 text-primary font-semibold hover:underline"
          >
            <Phone className="w-4 h-4" />
            <span>+91 98250 14890</span>
          </a>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Globe className="w-4 h-4" />
            <span>https://supporters.in</span>
          </span>
        </div>
      </div>
    </div>
  );
}
