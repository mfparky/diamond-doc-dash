import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2, Copy } from 'lucide-react';
import type { TeamRole } from '@/lib/team-membership';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Member {
  id: string;
  user_id: string;
  role: TeamRole;
  email?: string | null;
}

const ROLE_LABELS: Record<TeamRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
  scorekeeper: 'Scorekeeper',
};

const ADDABLE_ROLES: TeamRole[] = ['scorekeeper', 'member', 'admin'];

export function ManageScorekeepersDialog({ open, onOpenChange }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [callerRole, setCallerRole] = useState<TeamRole | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState('');
  const [addRole, setAddRole] = useState<TeamRole>('scorekeeper');
  const [busy, setBusy] = useState(false);
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);

  const isOwner = callerRole === 'owner';

  useEffect(() => {
    if (!open || !user) return;
    (async () => {
      const { data: tm } = await supabase
        .from('team_members')
        .select('team_id, role')
        .eq('user_id', user.id)
        .in('role', ['owner', 'admin'])
        .limit(1)
        .maybeSingle();
      if (!tm) {
        setDenied(true);
        return;
      }
      setDenied(false);
      const role = tm.role as TeamRole;
      setCallerRole(role);
      setTeamId(tm.team_id);
      await loadMembers(tm.team_id);
      const { data: code } = await supabase.rpc('get_own_team_join_code', { p_team_id: tm.team_id });
      setJoinCode(code ?? null);
    })();
  }, [open, user]);

  async function copyJoinCode() {
    if (!joinCode) return;
    await navigator.clipboard.writeText(joinCode);
    toast({ title: 'Join code copied' });
  }

  async function loadMembers(tid: string) {
    const { data } = await supabase
      .from('team_members')
      .select('id, user_id, role')
      .eq('team_id', tid);
    const rows = ((data || []) as Member[]).sort(
      (a, b) => ROLE_PRIORITY[b.role] - ROLE_PRIORITY[a.role],
    );
    // Look up emails from user_approvals
    if (rows.length) {
      const ids = rows.map(r => r.user_id);
      const { data: ap } = await supabase.from('user_approvals').select('user_id, email').in('user_id', ids);
      const emailMap = new Map((ap || []).map((a: any) => [a.user_id, a.email]));
      rows.forEach(r => { r.email = emailMap.get(r.user_id) ?? null; });
    }
    setMembers(rows);
  }

  async function addMember() {
    if (!teamId || !email.trim()) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('add_team_member', {
        p_team_id: teamId,
        p_email: email.trim(),
        p_role: addRole,
      });
      if (error) throw error;
      toast({ title: `${ROLE_LABELS[addRole]} added` });
      setEmail('');
      await loadMembers(teamId);
    } catch (e: any) {
      toast({ title: 'Could not add', description: e.message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(member: Member, role: TeamRole) {
    if (role === member.role || !teamId) return;
    const { error } = await supabase.rpc('set_team_member_role', {
      p_member_row_id: member.id,
      p_new_role: role,
    });
    if (error) {
      toast({ title: 'Could not change role', description: error.message, variant: 'destructive' });
      return;
    }
    await loadMembers(teamId);
  }

  async function remove(id: string) {
    const { error } = await supabase.rpc('remove_team_member', { p_member_row_id: id });
    if (error) {
      toast({ title: 'Could not remove', description: error.message, variant: 'destructive' });
      return;
    }
    if (teamId) await loadMembers(teamId);
  }

  /** Roles this caller may assign to this target row. */
  function allowedRoles(target: Member): TeamRole[] {
    if (target.role === 'owner') return ['owner'];
    if (isOwner) return ['admin', 'member', 'scorekeeper'];
    // Non-owner admins: member/scorekeeper targets only, no admin grants
    if (target.role === 'admin') return ['admin'];
    return ['member', 'scorekeeper'];
  }

  function canRemove(target: Member): boolean {
    if (target.role === 'owner') return false;
    if (isOwner) return true;
    return target.role === 'member' || target.role === 'scorekeeper';
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Team members</DialogTitle>
          <DialogDescription>
            Admins can manage the whole team — roster, outings, members — but can't touch ownership.
            Scorekeepers only get the live pitch counter. Members who joined with your team's code have full coach access.
          </DialogDescription>
        </DialogHeader>

        {denied ? (
          <p className="text-sm text-muted-foreground">
            Only team owners and admins can manage members.
          </p>
        ) : (
        <div className="space-y-4">
          {joinCode && (
            <div className="space-y-2">
              <Label>Your team's join code</Label>
              <div className="flex gap-2">
                <Input value={joinCode} readOnly className="font-mono" />
                <Button variant="outline" size="icon" onClick={copyJoinCode} aria-label="Copy join code">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share this with a co-coach — they enter it under "Create or join a team" to get full coach access instantly.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="member-email">Add by email</Label>
            <div className="flex gap-2">
              <Input
                id="member-email"
                type="email"
                placeholder="coach@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Select value={addRole} onValueChange={(v) => setAddRole(v as TeamRole)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ADDABLE_ROLES.filter(r => r !== 'admin' || isOwner).map(r => (
                    <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={addMember} disabled={busy || !email.trim()}>Add</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The user must sign up and be approved first.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Members ({members.length})</Label>
            {members.length === 0 ? (
              <p className="text-sm text-muted-foreground">None yet.</p>
            ) : (
              <ul className="space-y-1">
                {members.map(m => {
                  const roles = allowedRoles(m);
                  const removable = canRemove(m);
                  return (
                    <li key={m.id} className="flex items-center justify-between gap-2 rounded border border-border bg-card px-3 py-2">
                      <span className="text-sm truncate">
                        {m.email ?? m.user_id}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {roles.length === 1 ? (
                          <span className="text-xs text-muted-foreground px-2">
                            {ROLE_LABELS[m.role]}
                          </span>
                        ) : (
                          <Select
                            value={m.role}
                            onValueChange={(v) => changeRole(m, v as TeamRole)}
                          >
                            <SelectTrigger className="h-8 w-[130px] text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {roles.map(r => (
                                <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        {removable && (
                          <Button variant="ghost" size="icon" onClick={() => remove(m.id)} aria-label="Remove">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const ROLE_PRIORITY: Record<TeamRole, number> = { owner: 4, admin: 3, member: 2, scorekeeper: 1 };
