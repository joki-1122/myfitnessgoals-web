'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getAdminActions, getAdminTrainers } from '@/lib/adminServices';
import type { AdminAction } from '@/lib/adminServices';
import type { Trainer } from '@/models/trainer';
import { PaginationControls, formatDateTime } from './_billing-shared';

const PAGE_SIZE = 20;

function parseActionMetadata(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { old?: boolean; new?: boolean };
    if (parsed.old !== undefined && parsed.new !== undefined) {
      return `${parsed.old ? 'enabled' : 'disabled'} → ${parsed.new ? 'enabled' : 'disabled'}`;
    }
    return raw;
  } catch {
    return raw;
  }
}

function formatActionType(type: string) {
  return type.replace(/_/g, ' ');
}

export function AdminActionsTab({
  token,
  tableMaxHeight,
}: {
  token: string;
  tableMaxHeight: string;
}) {
  const [actions, setActions] = useState<AdminAction[]>([]);
  const [actionsTotalPages, setActionsTotalPages] = useState(1);
  const [actionsPage, setActionsPage] = useState(1);
  const [actionsLoading, setActionsLoading] = useState(false);
  const [trainers, setTrainers] = useState<Trainer[]>([]);

  const trainersById = useMemo(() => new Map(trainers.map((t) => [t.id, t])), [trainers]);

  useEffect(() => {
    getAdminTrainers(token, 1, 100).then((data) => setTrainers(data.items));
  }, [token]);

  const loadActions = useCallback(
    async (p: number) => {
      setActionsLoading(true);
      try {
        const data = await getAdminActions(token, p, PAGE_SIZE);
        setActions(data.items);
        setActionsTotalPages(data.total_pages);
      } finally {
        setActionsLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    loadActions(1);
  }, [loadActions]);

  return (
    <Card className="rounded-xl bg-card border border-border/60 shadow-none">
      <CardHeader>
        <CardTitle className="text-[15px] font-medium">Action History</CardTitle>
        <CardDescription>Audit log of all admin actions, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table
          containerClassName="overflow-auto scrollbar-thin"
          style={{ maxHeight: tableMaxHeight, minHeight: '200px' }}
        >
          <TableHeader className="sticky top-0 z-20 bg-secondary border-b border-border">
            <TableRow>
              <TableHead>Admin</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Change</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {actionsLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : actions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No actions recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              actions.map((action) => {
                const trainer = trainersById.get(action.target_id);
                return (
                  <TableRow key={action.id}>
                    <TableCell className="text-sm">{action.admin_email}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {formatActionType(action.action_type)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {trainer ? (
                        `${trainer.first_name} ${trainer.last_name}`
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">
                          {action.target_id.slice(0, 8)}...
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {parseActionMetadata(action.metadata)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDateTime(action.created_at)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <PaginationControls
          page={actionsPage}
          totalPages={actionsTotalPages}
          onPageChange={(next) => {
            setActionsPage(next);
            loadActions(next);
          }}
        />
      </CardContent>
    </Card>
  );
}
