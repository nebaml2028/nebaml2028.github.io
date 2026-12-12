import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import './Navbar.css';

export interface NavTab {
  id: string;
  label: string;
  accentColor: string;
}

export const WEDDING_TABS: NavTab[] = [
  { id: 'schedule', label: 'Schedule', accentColor: '#62C4FF' },
  { id: 'venue', label: 'Venue', accentColor: '#6CE09C' },
  { id: 'travel', label: 'Travel', accentColor: '#FFD857' },
  { id: 'faq', label: 'FAQ', accentColor: '#FF849D' },
];

interface NavbarProps {
  /** Normalized 0..1 opacity/entrance value after the centerpiece settles. */
  revealProgress: number;
  activeTab: string | null;
  onSelectTab: (tabId: string | null) => void;
  onBrandClick: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  revealProgress,
  activeTab,
  onSelectTab,
  onBrandClick,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isInteractive = revealProgress > 0.2;

  useEffect(() => {
    if (!isInteractive && mobileOpen) {
      setMobileOpen(false);
    }
  }, [isInteractive, mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleTabClick = (tabId: string) => {
    onSelectTab(activeTab === tabId ? null : tabId);
    setMobileOpen(false);
  };

  return (
    <>
      <header
        className={`wedding-nav-wrapper ${isInteractive ? 'is-interactive' : ''}`}
        aria-hidden={!isInteractive}
        style={{
          opacity: revealProgress,
          transform: `translateY(${(1 - revealProgress) * -10}px)`,
        }}
      >
        <nav className="wedding-nav" aria-label="Primary navigation">
          <button
            type="button"
            className="wedding-nav__brand"
            onClick={() => {
              setMobileOpen(false);
              onBrandClick();
            }}
            tabIndex={isInteractive ? 0 : -1}
          >
            <span className="wedding-nav__title">Nora &amp; Adam</span>
          </button>

          {/* Desktop right-aligned tabs */}
          <div className="wedding-nav__tabs" role="tablist" aria-label="Wedding sections">
            {WEDDING_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isInteractive ? 0 : -1}
                  className={`wedding-nav__tab ${isActive ? 'is-active' : ''}`}
                  style={{ '--tab-accent': tab.accentColor } as React.CSSProperties}
                  onClick={() => handleTabClick(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Mobile hamburger toggle */}
          <button
            type="button"
            className="wedding-nav__menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-wedding-drawer"
            tabIndex={isInteractive ? 0 : -1}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={21} strokeWidth={1.65} /> : <Menu size={21} strokeWidth={1.65} />}
          </button>
        </nav>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && isInteractive && (
        <>
          <div
            className="mobile-drawer-backdrop"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-wedding-drawer"
            className="mobile-drawer"
            role="dialog"
            aria-label="Navigation menu"
          >
            {WEDDING_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`mobile-drawer__tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleTabClick(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span
                    className="mobile-drawer__dot"
                    style={{
                      backgroundColor: tab.accentColor,
                      opacity: isActive ? 1 : 0.55,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
};
