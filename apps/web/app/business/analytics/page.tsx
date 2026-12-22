'use client';

import React from 'react';
import { cn } from '@supporters/ui-web/lib/utils';
import { BusinessNavHeader } from '@/features/business/hub-nav';
import { BarChart3, Eye, MapPin, MessageSquare, MousePointerClick, TrendingUp } from 'lucide-react';

export default function BusinessAnalyticsPage() {
  const cityMetrics = [
    { city: 'Ahmedabad', leads: 42, percentage: '38%', widthClass: 'w-[38%]' },
    { city: 'Surat', leads: 28, percentage: '25%', widthClass: 'w-[25%]' },
    { city: 'Vadodara', leads: 18, percentage: '16%', widthClass: 'w-[16%]' },
    { city: 'Rajkot', leads: 14, percentage: '12%', widthClass: 'w-[12%]' },
    { city: 'Mumbai', leads: 10, percentage: '9%', widthClass: 'w-[9%]' },
  ];

  const weeklyTrends = [
    { day: 'Mon', views: 1820, leads: 4, heightClass: 'h-[61%]' },
    { day: 'Tue', views: 2150, leads: 6, heightClass: 'h-[72%]' },
    { day: 'Wed', views: 2480, leads: 7, heightClass: 'h-[83%]' },
    { day: 'Thu', views: 2900, leads: 9, heightClass: 'h-[97%]' },
    { day: 'Fri', views: 2750, leads: 8, heightClass: 'h-[92%]' },
    { day: 'Sat', views: 1600, leads: 3, heightClass: 'h-[53%]' },
    { day: 'Sun', views: 1120, leads: 2, heightClass: 'h-[37%]' },
  ];

  return (
    <div className="space-y-6 pb-12">
      <BusinessNavHeader />

      <header className="flex items-center gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <BarChart3 className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Impressions, catalogue clicks and regional buyer engagement
          </p>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Eye className="size-4" aria-hidden />
            </span>
            <span>30-day impressions</span>
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">48,920</p>
          <span className="block text-xs font-medium text-success">+22.4% vs last period</span>
        </div>

        <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <MousePointerClick className="size-4" aria-hidden />
            </span>
            <span>Catalogue clicks</span>
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">6,410</p>
          <span className="block text-xs text-muted-foreground">13.1% CTR engagement</span>
        </div>

        <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <MessageSquare className="size-4" aria-hidden />
            </span>
            <span>Enquiries generated</span>
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">112</p>
          <span className="block text-xs font-medium text-success">+14 this week vs last week</span>
        </div>

        <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <TrendingUp className="size-4" aria-hidden />
            </span>
            <span>Buyer conversion</span>
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">4.8%</p>
          <span className="block text-xs text-muted-foreground">Industry benchmark: 2.5%</span>
        </div>
      </div>

      {/* Asymmetric Visual Analytics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Weekly Traffic Chart */}
        <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between border-b border-border/70 pb-3.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Weekly Social Feed Impressions
            </h2>
            <span className="rounded-full bg-primary-soft px-3 py-1 font-mono text-xs font-semibold tabular-nums text-primary">
              14,820 total
            </span>
          </div>

          <div className="flex h-52 items-end justify-between gap-2 pt-4">
            {weeklyTrends.map((w) => (
              <div key={w.day} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-40 w-full items-end overflow-hidden rounded-t-xl bg-muted/50">
                  <div
                    className={cn(
                      'w-full rounded-t-xl bg-gradient-to-t from-primary to-[#3B82F6] transition-opacity hover:opacity-90',
                      w.heightClass,
                    )}
                    title={`${w.views} views, ${w.leads} leads`}
                  />
                </div>
                <span className="font-mono text-[11px] font-medium text-muted-foreground">
                  {w.day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Regional Buyer Geographic Breakdown */}
        <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border/70 pb-3.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Buyer Engagement by Hub
            </h2>
            <span className="text-xs font-medium text-muted-foreground">Western India</span>
          </div>

          <div className="space-y-3.5 pt-1">
            {cityMetrics.map((c) => (
              <div key={c.city} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <MapPin className="size-3.5 text-primary" aria-hidden />
                    {c.city}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {c.leads} ({c.percentage})
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                  <div className={cn('h-full rounded-full bg-primary', c.widthClass)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
