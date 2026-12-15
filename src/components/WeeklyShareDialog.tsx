import { useMemo, useState } from 'react';
import { Outing, Pitcher } from '@/types/pitcher';
import { generateWeeklyArmSummary } from '@/lib/weekly-share';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Share2, Copy, Check } from 'lucide-react';

interface WeeklyShareDialogProps {
  pitchers: Pitcher[];
  outings: Outing[];
}

export function WeeklyShareDialog({ pitchers, outings }: WeeklyShareDialogProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const summary = useMemo(
    () => generateWeeklyArmSummary(pitchers, outings),
    [pitchers, outings],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      toast({ title: 'Summary copied!', description: 'Paste into your team group chat.' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Could not copy to clipboard.', variant: 'destructive' });
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      handleCopy();
      return;
    }
    try {
      await navigator.share({ title: 'Weekly Arm Status', text: summary });
    } catch (err: any) {
      if (err?.name !== 'AbortError') handleCopy();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-2 text-muted-foreground hover:text-foreground"
          aria-label="Share weekly arm status"
        >
          <Share2 className="w-5 h-5" />
          <span className="hidden sm:inline text-sm font-medium">Share week</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Weekly arm status</DialogTitle>
        </DialogHeader>
        <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-xs font-mono text-foreground">
          {summary}
        </pre>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={handleCopy}>
            {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
            Copy text
          </Button>
          {'share' in navigator && (
            <Button className="flex-1" onClick={handleNativeShare}>
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">
          One line per arm — this week's pitches, rest status, and any flags. Paste into a parent group chat before tournaments.
        </p>
      </DialogContent>
    </Dialog>
  );
}
