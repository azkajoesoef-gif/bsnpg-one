"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { BSNPGLogo } from "@/components/bsnpg-logo";
import { signOut } from "@/app/actions/auth";
import { WorkspaceContextRail } from "@/app/workspace-context-rail";

export type UnifiedModule =
  | "command-center"
  | "witness-management"
  | "portal-saksi"
  | "pengamanan-suara"
  | "input-data"
  | "personel"
  | "organisasi"
  | "academy"
  | "kegiatan"
  | "laporan"
  | "dokumen"
  | "ai-assistant";

type NavigationItem = { id: UnifiedModule; label: string; href: string; icon: string };
type NavigationGroup = { id: string; label: string; items: NavigationItem[] };

const navGroups: NavigationGroup[] = [
  {
    id: "operasional",
    label: "OPERASIONAL",
    items: [
      { id: "command-center", label: "Command Center", href: "/", icon: "⌖" },
      { id: "witness-management", label: "Pengelolaan Saksi", href: "/pengelolaan-saksi", icon: "◉" },
      { id: "portal-saksi", label: "Portal Saksi", href: "/portal-saksi", icon: "◎" },
    ],
  },
  {
    id: "operasional-pemilu",
    label: "OPERASIONAL PEMILU",
    items: [
      { id: "pengamanan-suara", label: "Pengamanan Suara", href: "/pengamanan-suara", icon: "◈" },
    ],
  },
  {
    id: "manajemen",
    label: "MANAJEMEN",
    items: [
      { id: "input-data", label: "Pusat Input Data", href: "/input-data", icon: "▤" },
      { id: "personel", label: "Personel", href: "/personel", icon: "♙" },
      { id: "organisasi", label: "Organisasi", href: "/organisasi", icon: "⌘" },
      { id: "academy", label: "BSNPG Academy", href: "/academy", icon: "▣" },
      { id: "kegiatan", label: "Kegiatan", href: "/kegiatan", icon: "◷" },
      { id: "laporan", label: "Laporan", href: "/laporan", icon: "▤" },
      { id: "dokumen", label: "Dokumen", href: "/dokumen", icon: "▱" },
    ],
  },
  {
    id: "intelligence",
    label: "ANALISIS",
    items: [
      { id: "ai-assistant", label: "Asisten AI", href: "/ai-assistant", icon: "✦" },
    ],
  },
];

const moduleLabels: Record<UnifiedModule, string> = {
  "command-center": "Command Center",
  "witness-management": "Pengelolaan Saksi",
  "portal-saksi": "Portal Saksi Lapangan",
  "pengamanan-suara": "Pengamanan Suara",
  "input-data": "Pusat Input Data",
  personel: "Personel",
  organisasi: "Organisasi",
  academy: "BSNPG Academy",
  kegiatan: "Kegiatan",
  laporan: "Laporan",
  dokumen: "Dokumen",
  "ai-assistant": "Asisten AI",
};

export function UnifiedModuleFrame({
  email,
  activeModule,
  children,
  demoMode = false,
}: {
  email: string;
  activeModule: UnifiedModule;
  children: ReactNode;
  demoMode?: boolean;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isCommandModule = activeModule === "command-center" || activeModule === "witness-management" || activeModule === "portal-saksi";

  function renderNavigation(mobile = false) {
    return navGroups.map((group) => (
      <div key={group.id} className="sidebar-nav-group">
        <p className="sidebar-group-label">{group.label}</p>
        <div className="space-y-1">
          {group.items.map((item) => {
            const active = item.id === activeModule;
            return (
              <Link
                key={item.id}
                href={item.href}
                title={sidebarCollapsed && !mobile ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => setDrawerOpen(false)}
                className={"sidebar-link" + (active ? " is-active" : "")}
              >
                <span className="sidebar-link-icon" aria-hidden="true">{item.icon}</span>
                <span className="sidebar-link-label">{item.label}</span>
                {item.id === "ai-assistant" && <span className="sidebar-ai-tag">AI</span>}
                {active && <span className="sidebar-active-marker" aria-hidden="true" />}
              </Link>
            );
          })}
        </div>
      </div>
    ));
  }

  return (
    <div className={"command-shell app-shell" + (sidebarCollapsed ? " sidebar-is-collapsed" : "")}>
      {drawerOpen && (
        <button
          type="button"
          aria-label="Tutup menu navigasi"
          className="mobile-sidebar-backdrop"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside className={"command-sidebar" + (drawerOpen ? " is-open" : "")} aria-label="Navigasi utama">
        <div className="sidebar-brand-row">
          <Link href="/" className="sidebar-brand" onClick={() => setDrawerOpen(false)}>
            <BSNPGLogo size={42} priority />
            <span className="sidebar-brand-copy">
              <strong>BSNPG <em>ONE</em></strong>
              <small>DKI JAKARTA</small>
            </span>
          </Link>
          <button
            type="button"
            className="sidebar-collapse-button"
            onClick={() => setSidebarCollapsed((value) => !value)}
            aria-label={sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          >
            {sidebarCollapsed ? "›" : "‹"}
          </button>
          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup navigasi"
          >
            ×
          </button>
        </div>

        <div className="sidebar-workspace-card">
          <span className="sidebar-workspace-symbol">◈</span>
          <span className="sidebar-workspace-copy">
            <strong>Pusat Operasi DKI Jakarta</strong>
            <small>Badan Saksi Nasional · DKI</small>
          </span>
          <span className="sidebar-online-dot" title="Portal aktif" />
        </div>

        <nav className="sidebar-navigation" aria-label="Menu modul">
          {renderNavigation()}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-account">
            <span className="sidebar-avatar" aria-hidden="true">
              {(email || "BSNPG").slice(0, 1).toUpperCase()}
            </span>
            <span className="sidebar-account-copy">
              <strong>{demoMode ? "Akun Uji" : "Akun Organisasi"}</strong>
              <small title={email}>{email || (demoMode ? "admin@bsnpg.demo" : "Akun BSNPG")}</small>
            </span>
          </div>
          <form action={signOut}>
            <button type="submit" className="sidebar-signout">
              <span aria-hidden="true">↪</span>
              <span className="sidebar-signout-label">Keluar dari sistem</span>
            </button>
          </form>
          <p className="sidebar-version">BSNPG ONE · DKI JAKARTA</p>
        </div>
      </aside>

      <div className="command-main-column">
        <header className="command-topbar">
          <div className="topbar-leading">
            <button
              type="button"
              className="mobile-nav-toggle"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka navigasi"
              aria-expanded={drawerOpen}
            >
              ☰
            </button>
            <div className="topbar-breadcrumb">
              <span>BSNPG ONE</span>
              <span className="topbar-breadcrumb-separator">/</span>
              <strong>{moduleLabels[activeModule]}</strong>
            </div>
          </div>
          <div className="topbar-trailing">
            <span className={"topbar-mode" + (demoMode ? " is-demo" : "")}>
              <span className="topbar-mode-dot" />
              {demoMode ? "MODE SIMULASI" : "MODE TERINTEGRASI"}
            </span>
            <span className="topbar-account-email" title={email}>{email || "Akun BSNPG"}</span>
          </div>
        </header>

        <div className="command-main-scroll">
          {demoMode && (
            <div role="status" className="demo-session-banner">
              <span>
                <strong>PREVIEW / AKUN UJI</strong>
                <span>Data contoh tersimpan lokal. Database dan layanan produksi tidak digunakan oleh sesi ini.</span>
              </span>
              <span className="demo-session-readonly">ISOLATED DEMO</span>
            </div>
          )}

          <div className={"workspace-stage" + (isCommandModule ? " is-command-workspace" : "")}>
            <main className={"workspace-primary module-" + activeModule}>
              {children}
            </main>
            <WorkspaceContextRail module={activeModule} demoMode={demoMode} />
          </div>
          <footer className="workspace-footer">
            BSNPG ONE <span>·</span> Platform koordinasi dan manajemen operasional DKI Jakarta
          </footer>
        </div>
      </div>
    </div>
  );
}
