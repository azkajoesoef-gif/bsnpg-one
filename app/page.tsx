
"use client";

import { useState } from "react";

const menus = [
  { name: "Dashboard", icon: "◫" },
  { name: "Personel", icon: "♙" },
  { name: "Organisasi", icon: "♧" },
  { name: "BSNPG Academy", icon: "▣" },
  { name: "Kegiatan", icon: "◷" },
  { name: "Laporan", icon: "▤" },
  { name: "Dokumen", icon: "▱" },
];

export default function Home() {
  const [active, setActive] = useState("Dashboard");

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-800 flex">
      {/* Sidebar */}
      <aside className="w-[250px] bg-[#101c35] text-white min-h-screen hidden md:flex flex-col">
        <div className="px-7 py-8 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#f4c542] flex items-center justify-center text-[#101c35] font-black text-xl">
              B
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">BSNPG ONE</h1>
              <p className="text-xs text-slate-400">Management System</p>
            </div>
          </div>
        </div>

        <div className="px-6 pt-7 pb-3 text-[10px] uppercase tracking-[2px] text-slate-500 font-bold">
          Main Menu
        </div>

        <nav className="px-3 space-y-1">
          {menus.map((menu) => (
            <button
              key={menu.name}
              onClick={() => setActive(menu.name)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
                active === menu.name
                  ? "bg-[#f4c542] text-[#101c35] font-semibold"
                  : "text-slate-300 hover:bg-white/5"
              }`}
            >
              <span className="text-lg w-6">{menu.icon}</span>
              {menu.name}
            </button>
          ))}
        </nav>

        <div className="px-6 pt-8 pb-3 text-[10px] uppercase tracking-[2px] text-slate-500 font-bold">
          System
        </div>

        <nav className="px-3">
          <button
            onClick={() => setActive("AI Assistant")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm ${
              active === "AI Assistant"
                ? "bg-[#f4c542] text-[#101c35] font-semibold"
                : "text-slate-300 hover:bg-white/5"
            }`}
          >
            <span className="text-lg w-6">✦</span>
            AI Assistant
          </button>
        </nav>

        <div className="mt-auto p-5">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
            <div className="text-xs text-slate-400 mb-2">BSNPG ONE</div>
            <div className="text-sm font-semibold">Organizational Platform</div>
            <div className="text-xs text-slate-500 mt-2">
              Integrated Management
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200 px-5 md:px-10 py-5 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-400 mb-1">BSNPG DKI Jakarta</p>
            <h2 className="text-xl font-bold">{active}</h2>
          </div>

          <div className="flex items-center gap-4">
            <button className="hidden sm:block border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-500">
              ◉ Search
            </button>
            <button className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
              ♧
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#101c35] text-white flex items-center justify-center font-bold">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold">Administrator</p>
                <p className="text-xs text-slate-400">BSNPG DKI Jakarta</p>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-5 md:p-10 max-w-[1600px] mx-auto">
          <div className="flex flex-col lg:flex-row justify-between gap-4 mb-8">
            <div>
              <p className="text-slate-500 text-sm mb-2">
                Overview &amp; Management
              </p>
              <h1 className="text-3xl font-bold tracking-tight">
                Welcome to BSNPG ONE
              </h1>
              <p className="text-slate-500 mt-2 text-sm">
                Integrated organizational management platform.
              </p>
            </div>

            <div className="flex gap-3">
              <button className="bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm font-medium">
                ↓ Export Report
              </button>
              <button
                onClick={() => setActive("Kegiatan")}
                className="bg-[#101c35] text-white px-5 py-3 rounded-xl text-sm font-medium hover:bg-[#1b2d50]"
              >
                + New Activity
              </button>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            {[
              {
                title: "Total Personnel",
                value: "—",
                detail: "Personnel database",
                icon: "♙",
              },
              {
                title: "Organizational Units",
                value: "—",
                detail: "Structure & administration",
                icon: "♧",
              },
              {
                title: "Programs & Activities",
                value: "—",
                detail: "Activity management",
                icon: "◷",
              },
              {
                title: "Academy Progress",
                value: "—",
                detail: "Training & development",
                icon: "▣",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-slate-500">{item.title}</p>
                    <h3 className="text-3xl font-bold mt-4">{item.value}</h3>
                  </div>
                  <div className="w-12 h-12 bg-[#f4c542]/20 text-[#101c35] rounded-xl flex items-center justify-center text-xl">
                    {item.icon}
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-4">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Main panels */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-bold text-lg">Platform Modules</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Access your organizational workspace
                  </p>
                </div>
                <span className="text-xs text-slate-400">Overview</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    title: "Personnel Management",
                    desc: "Personnel profiles and administrative records",
                    icon: "♙",
                    menu: "Personel",
                  },
                  {
                    title: "Organization",
                    desc: "Organizational structure and unit management",
                    icon: "♧",
                    menu: "Organisasi",
                  },
                  {
                    title: "BSNPG Academy",
                    desc: "Learning, training and competency development",
                    icon: "▣",
                    menu: "BSNPG Academy",
                  },
                  {
                    title: "Activity Management",
                    desc: "Planning, documentation and activity tracking",
                    icon: "◷",
                    menu: "Kegiatan",
                  },
                  {
                    title: "Reporting Center",
                    desc: "Reports, monitoring and documentation",
                    icon: "▤",
                    menu: "Laporan",
                  },
                  {
                    title: "Document Repository",
                    desc: "Centralized document management",
                    icon: "▱",
                    menu: "Dokumen",
                  },
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() => setActive(item.menu)}
                    className="text-left p-5 rounded-xl border border-slate-200 hover:border-[#f4c542] hover:bg-[#fffdf5] transition group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#101c35] text-[#f4c542] flex items-center justify-center text-xl">
                        {item.icon}
                      </div>
                      <div>
                        <h4 className="font-semibold group-hover:text-[#a67c00]">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-2 leading-5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Panel */}
            <div className="space-y-6">
              <div className="bg-[#101c35] text-white rounded-2xl p-7">
                <div className="flex justify-between items-center">
                  <span className="text-[#f4c542] text-sm font-semibold">
                    BSNPG ONE
                  </span>
                  <span className="text-xl">✦</span>
                </div>
                <h3 className="text-xl font-bold mt-5">
                  AI Organizational Assistant
                </h3>
                <p className="text-sm text-slate-400 mt-3 leading-6">
                  Intelligent assistance for administration, documentation and
                  organizational workflows.
                </p>
                <button
                  onClick={() => setActive("AI Assistant")}
                  className="w-full bg-[#f4c542] text-[#101c35] rounded-xl py-3 mt-6 font-semibold text-sm"
                >
                  Open AI Assistant →
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h3 className="font-bold">Quick Access</h3>
                <p className="text-sm text-slate-500 mt-1 mb-5">
                  Frequently used functions
                </p>

                {[
                  "Create activity report",
                  "Browse documents",
                  "View organization",
                  "Open academy",
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() =>
                      setActive(
                        [
                          "Laporan",
                          "Dokumen",
                          "Organisasi",
                          "BSNPG Academy",
                        ][i]
                      )
                    }
                    className="w-full flex justify-between items-center py-3 border-b last:border-0 border-slate-100 text-sm hover:text-[#a67c00]"
                  >
                    {item}
                    <span>→</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-400">
            <p>BSNPG ONE · Organizational Management Platform</p>
            <p>Prototype v0.1 · Development Environment</p>
          </div>
        </div>
      </main>
    </div>
  );
}
