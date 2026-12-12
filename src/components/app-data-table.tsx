'use client';

import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import * as React from 'react';
import { useTranslations } from 'next-intl';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  filterColumnKey?: string;
  hideSearch?: boolean;
  externalFilterValue?: string;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  noResultsTitle?: string;
  noResultsDescription?: string;
  maxHeight?: string;
  stickyHeader?: boolean;
  enablePagination?: boolean;
  loading?: boolean;
  fillParent?: boolean;
}

function getColumnClassName(column: { columnDef: { meta?: unknown } }): string {
  const meta = column.columnDef.meta;
  if (meta && typeof meta === 'object' && 'className' in meta) {
    return (meta as { className: string }).className;
  }
  return '';
}

export function AppDataTable<TData, TValue>({
  columns,
  data,
  filterColumnKey = 'name',
  hideSearch = false,
  externalFilterValue,
  emptyStateTitle,
  emptyStateDescription,
  noResultsTitle,
  noResultsDescription,
  maxHeight,
  stickyHeader = false,
  enablePagination = true,
  loading = false,
  fillParent = false,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const t = useTranslations();

  // Update column filters when external filter value changes
  React.useEffect(() => {
    if (externalFilterValue !== undefined && externalFilterValue !== '') {
      setColumnFilters([{ id: filterColumnKey, value: externalFilterValue }]);
    } else {
      setColumnFilters([]);
    }
  }, [externalFilterValue, filterColumnKey]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  });

  const emptyStateInner = (hasFilters: boolean) => (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      {hasFilters ? (
        <>
          <div className="text-4xl mb-2">🔍</div>
          <h3 className="text-lg font-light mb-1">{noResultsTitle || t('No results found')}</h3>
          <p className="text-sm text-muted-foreground">
            {noResultsDescription || t('Try adjusting your search')}
          </p>
        </>
      ) : (
        <>
          <div className="text-4xl mb-2">📋</div>
          <h3 className="text-lg font-light mb-1">{emptyStateTitle || t('No data')}</h3>
          <p className="text-sm text-muted-foreground">
            {emptyStateDescription || t('No data available')}
          </p>
        </>
      )}
    </div>
  );

  const renderEmptyState = (hasFilters: boolean) => (
    <TableRow>
      <TableCell colSpan={columns.length} className="h-24 text-center">
        {emptyStateInner(hasFilters)}
      </TableCell>
    </TableRow>
  );

  const hasActiveFilters = table.getState().columnFilters.length > 0;
  const isEmpty = table.getRowModel().rows.length === 0;

  return (
    <div className={cn(fillParent && 'h-full flex flex-col min-h-0')}>
      {!hideSearch && (
        <div className="flex items-center py-4">
          <Input
            placeholder={t('Filter') + '...'}
            value={(table.getColumn(filterColumnKey)?.getFilterValue() as string) ?? ''}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              table.getColumn(filterColumnKey)?.setFilterValue(event.target.value)
            }
            className="max-w-sm"
          />
        </div>
      )}
      <div
        className={cn(
          'relative rounded-lg ring-1 ring-border overflow-hidden',
          fillParent && 'flex-1 min-h-0 flex flex-col',
        )}
      >
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/40">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        {stickyHeader ? (
          <>
            {/* Fixed Header */}
            <div className="w-full overflow-x-auto rounded-t-lg">
              <table className="w-full caption-bottom text-sm table-fixed min-w-[600px]">
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead
                          key={header.id}
                          className={cn(getColumnClassName(header.column))}
                          style={{ width: `${header.getSize()}px` }}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
              </table>
            </div>
            {/* Scrollable Body */}
            <div
              className={cn(
                'overflow-auto scrollbar-thin',
                fillParent && 'flex-1 min-h-0',
                fillParent && isEmpty && 'flex items-center justify-center',
              )}
              style={
                !fillParent && maxHeight
                  ? { maxHeight, scrollbarGutter: 'stable' }
                  : { scrollbarGutter: 'stable' }
              }
            >
              {fillParent && isEmpty ? (
                emptyStateInner(hasActiveFilters)
              ) : (
                <table className="w-full caption-bottom text-sm table-fixed min-w-[600px]">
                  <TableBody>
                    {table.getRowModel().rows.length
                      ? table.getRowModel().rows.map((row) => (
                          <TableRow key={row.id}>
                            {row.getVisibleCells().map((cell) => (
                              <TableCell
                                key={cell.id}
                                className={cn(getColumnClassName(cell.column))}
                                style={{ width: `${cell.column.getSize()}px` }}
                              >
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      : renderEmptyState(hasActiveFilters)}
                  </TableBody>
                </table>
              )}
            </div>
          </>
        ) : (
          <Table containerClassName="ring-0 rounded-none">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className={cn(getColumnClassName(header.column))}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length
                ? table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className={cn(getColumnClassName(cell.column))}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : renderEmptyState(table.getState().columnFilters.length > 0)}
            </TableBody>
          </Table>
        )}
      </div>
      {enablePagination && (
        <div className="pt-2 pb-1">
          <DataTablePagination table={table} />
        </div>
      )}
    </div>
  );
}
