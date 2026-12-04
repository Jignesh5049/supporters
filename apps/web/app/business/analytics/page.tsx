'use client';

import React from 'react';
import { BusinessNavHeader } from '@/features/business/hub-nav';
import { MapPin } from 'lucide-react';

export default function BusinessAnalyticsPage() {
  const cityMetrics = [
    { city: 'Ahmedabad', leads: 42, percentage: '38%' },
    { city: 'Surat', leads: 28, percentage: '25%' },
    { city: 'Vadodara', leads: 18, percentage: '16%' },
    { city: 'Rajkot', leads: 14, percentage: '12%' },
    { city: 'Mumbai', leads: 10, percentage: '9%' },
  ];

  const weeklyTrends = [
    { day: 'Mon', views: 1820, leads: 4 },
    { day: 'Tue', views: 2150, leads: 6 },
    { day: 'Wed', views: 2480, leads: 7 },
    { day: 'Thu', views: 2900, leads: 9 },
    { day: 'Fri', views: 2750, leads: 8 },
    { day: 'Sat', views: 1600, leads: 3 },
    { day: 'Sun', views: 1120, leads: 2 },
  ];

  return (
    <div className="space-y-6 pb-12">
      <BusinessNavHeader />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground">30-day impressions</span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">48,920</p>
          <span className="text-xs text-success font-medium">+22.4% vs last period</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Catalogue clicks</span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">6,410</p>
          <span className="text-xs text-muted-foreground">13.1% CTR engagement</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Enquiries generated</span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">112</p>
          <span className="text-xs text-success font-medium">+14 this week vs last week</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Buyer conversion</span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">4.8%</p>
          <span className="text-xs text-muted-foreground">Industry benchmark: 2.5%</span>
        </div>
      </div>

      {/* Asymmetric Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Weekly Traffic Chart */}
        <div className="lg:col-span-3 bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">
              Weekly Social Feed Impressions
            </h3>
            <span className="font-mono text-xs tabular-nums text-primary font-medium">
              14,820 total
            </span>
          </div>

          <div className="pt-4 flex items-end justify-between h-52 gap-2">
            {weeklyTrends.map((w) => {
              const heightPercent = Math.round((w.views / 3000) * 100);
              return (
                <div key={w.day} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-muted rounded-t-xl h-40 flex items-end">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className="w-full bg-primary rounded-t-xl transition-colors hover:bg-primary-hover"
                      title={`${w.views} views, ${w.leads} leads`}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-medium text-muted-foreground">
                    {w.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Regional Buyer Geographic Breakdown */}
        <div className="lg:col-span-2 bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Buyer Engagement by Hub</h3>
            <span className="text-xs text-muted-foreground">Western India</span>
          </div>

          <div className="space-y-3 pt-2">
            {cityMetrics.map((c) => (
              <div key={c.city} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                    {c.city}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {c.leads} ({c.percentage})
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div style={{ width: c.percentage }} className="h-full bg-primary rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
