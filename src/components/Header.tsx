import hawksLogo from '@/assets/hawks-logo.png';
import { useScrollDirection } from '@/hooks/use-scroll-direction';
import { useIsMobile } from '@/hooks/use-mobile';
import { ThemeToggle } from '@/components/ThemeToggle';

/**
 * Mobile-only app bar: centered logo + theme toggle. Hidden on sm+ where the
 * LeftRail sidebar takes over navigation. Slides away on scroll-down.
 */
export function Header() {
  const scrollDirection = useScrollDirection();
  const isMobile = useIsMobile();

  const isHidden = isMobile && scrollDirection === 'down';

  return (
    <header
      className={`sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50 transition-transform duration-300 ${
        isHidden ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="container mx-auto px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="w-9" />
          <img
            src={hawksLogo}
            alt="Newmarket Hawks Logo"
            className="h-8 w-auto object-contain"
          />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
