'use client';

import { Home, Keyboard, BarChart3, Layers } from 'lucide-react';
import { navigate } from '@/lib/router';
import { cn } from '@/lib/utils';

const ITEMS = [
  { name: 'Home', icon: Home, route: '/' },
  { name: 'Levels', icon: Layers, route: '/levels' },
  { name: 'Practice', icon: Keyboard, route: '/practice' },
  { name: 'Progress', icon: BarChart3, route: '/progress' },
];

export default function BottomNav({ current }: { current: string }) {
  const isActive = (route: string) =>
    route === '/' ? current === 'home' : current === route.slice(1);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map((item) => (
          <button
            key={item.route}
            type="button"
            onClick={() => navigate(item.route)}
            aria-current={isActive(item.route) ? 'page' : undefined}
            className={cn(
              'relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-medium transition-colors',
              isActive(item.route) ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            {isActive(item.route) && (
              <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primary" aria-hidden />
            )}
            <item.icon className={cn('h-[18px] w-[18px]', isActive(item.route) && 'stroke-[2.4]')} />
            {item.name}
          </button>
        ))}
      </div>
    </nav>
  );
}
