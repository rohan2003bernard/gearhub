'use client';
import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface AdaptiveLayoutBuilderProps {
  leftSidebar: React.ReactNode;
  centerContent: (props: { toggleLeftSidebar: () => void }) => React.ReactNode;
  rightPanel: React.ReactNode;
  isRightPanelOpen: boolean;
  setIsRightPanelOpen: (open: boolean) => void;
  isLeftSidebarOpen: boolean;
  setIsLeftSidebarOpen: (open: boolean) => void;
}

export function AdaptiveLayoutBuilder({
  leftSidebar,
  centerContent,
  rightPanel,
  isRightPanelOpen,
  setIsRightPanelOpen,
  isLeftSidebarOpen,
  setIsLeftSidebarOpen
}: AdaptiveLayoutBuilderProps) {
  // Close drawers on 'Escape' key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLeftSidebarOpen(false);
        if (window.innerWidth < 1024) {
          setIsRightPanelOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsRightPanelOpen, setIsLeftSidebarOpen]);

  return (
    <div className="flex h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      
      {/* Desktop Left Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors z-10">
        {leftSidebar}
      </aside>

      {/* Mobile/Tablet Left Sidebar Drawer (< 1024px) */}
      {isLeftSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div 
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsLeftSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[80%] bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col animate-in slide-in-from-left">
            <button 
              onClick={() => setIsLeftSidebarOpen(false)}
              className="absolute top-4 right-4 p-3 min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
            {leftSidebar}
          </aside>
        </div>
      )}

      {/* Center Main Content */}
      <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden relative z-0">
        {centerContent({ toggleLeftSidebar: () => setIsLeftSidebarOpen(true) })}
      </main>

      {/* Right Panel (Copilot/Chat) */}
      {/* On Desktop: Persistent sidebar if open. On Mobile/Tablet: Slide-over drawer */}
      <aside 
        className={`
          fixed inset-y-0 right-0 z-50 w-full sm:w-[400px] bg-white dark:bg-slate-900 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0 lg:shadow-none lg:border-l lg:border-slate-200 lg:dark:border-slate-800 lg:shrink-0 lg:w-[400px]
          ${isRightPanelOpen ? 'translate-x-0' : 'translate-x-full lg:hidden'}
        `}
      >
        {rightPanel}
      </aside>
    </div>
  );
}
