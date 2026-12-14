import { ReactNode, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface MoreSheetItem {
  id: string;
  label: string;
  description?: string;
  icon: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  /** Section this item is grouped under. Items without a group render first, ungrouped. */
  group?: string;
}

interface MoreSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: MoreSheetItem[];
  title?: string;
  description?: string;
}

export function MoreSheet({
  open,
  onOpenChange,
  items,
  title = 'More tools',
  description = 'Game-day tools first. Everything else is a tap away.',
}: MoreSheetProps) {
  const handleSelect = (item: MoreSheetItem) => {
    if (item.disabled) return;
    item.onSelect();
    onOpenChange(false);
  };

  // Preserve first-appearance order of groups; ungrouped items form a
  // leading, unlabeled section.
  const groups: { name: string | null; items: MoreSheetItem[] }[] = [];
  for (const item of items) {
    const key = item.group ?? null;
    let bucket = groups.find((g) => g.name === key);
    if (!bucket) {
      bucket = { name: key, items: [] };
      groups.push(bucket);
    }
    bucket.items.push(item);
  }

  // The first group is the dugout shelf — always open. Later sections start
  // collapsed so the sheet reads as a short menu, not a wall of options.
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(groups[0]?.name ? [groups[0].name] : []),
  );

  const toggleGroup = (name: string | null) => {
    if (name === null) return;
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const renderItem = (item: MoreSheetItem) => (
    <li key={item.id}>
      <button
        type="button"
        onClick={() => handleSelect(item)}
        disabled={item.disabled}
        className={cn(
          'flex w-full items-center gap-4 py-3.5 text-left transition-colors',
          'min-h-[56px] active:bg-secondary/60',
          item.disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:bg-secondary/40',
        )}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground">
          {item.icon}
        </span>
        <span className="flex-1">
          <span className="block font-medium text-foreground">{item.label}</span>
          {item.description && (
            <span className="block text-sm text-muted-foreground">
              {item.description}
            </span>
          )}
        </span>
      </button>
    </li>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-2xl max-h-[85vh] overflow-y-auto sm:max-w-md sm:mx-auto"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="font-display text-2xl font-semibold">{title}</SheetTitle>
          {description && (
            <SheetDescription>{description}</SheetDescription>
          )}
        </SheetHeader>
        <div className="mt-2">
          {groups.map((section) => {
            const isOpen =
              section.name === null || (section.name !== null && expanded.has(section.name));
            return (
              <div key={section.name ?? '__ungrouped'}>
                {section.name && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(section.name)}
                    className="flex w-full items-baseline justify-between border-b border-border py-3 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-display text-lg font-semibold text-foreground">
                      {section.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground tnum">
                      {section.items.length}
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 transition-transform',
                          !isOpen && '-rotate-90',
                        )}
                      />
                    </span>
                  </button>
                )}
                {isOpen && (
                  <ul className="divide-y divide-border">
                    {section.items.map(renderItem)}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
