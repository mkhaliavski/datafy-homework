import type { PropsWithChildren } from 'react';
import { tv, type VariantProps } from 'tailwind-variants/lite';

/** As tall as its rows, up to the height of its parent. Holds a `Table.Grid` and, below it, a `Table.Footer`. */
function Root({ children }: PropsWithChildren) {
  return (
    <div className="flex max-h-full flex-col overflow-hidden rounded-card border border-shell bg-surface text-table shadow-card">
      {children}
    </div>
  );
}

/**
 * The table itself, which scrolls in both directions inside `Table.Root`. It takes the full width. Each
 * column has the width of its header cell, or more if its content needs it.
 */
function Grid({ children }: PropsWithChildren) {
  return (
    // The scroll padding keeps a focused control from ending up behind the header.
    <div className="@container isolate min-h-0 scroll-pt-14 overflow-auto">
      <table className="w-full border-separate border-spacing-0 text-left whitespace-nowrap">
        {children}
      </table>
    </div>
  );
}

/** Its row stays in place while the body scrolls under it. */
function Header({ children }: PropsWithChildren) {
  return (
    <thead>
      <tr>{children}</tr>
    </thead>
  );
}

const headerCell = tv({
  base: 'sticky top-0 border-b border-shell bg-surface px-2 py-2.5 text-xs font-medium text-secondary',
  variants: {
    /** Stays at the left edge while the other columns scroll sideways. For the first column. */
    isPinned: { true: 'left-0 z-3', false: 'z-2' },
  },
  defaultVariants: { isPinned: false },
});

type HeaderCellProps = PropsWithChildren<VariantProps<typeof headerCell>> & {
  /** Of the whole column, such as "24%". */
  width: string;
};

function HeaderCell({ isPinned, width, children }: HeaderCellProps) {
  return (
    <th scope="col" className={headerCell({ isPinned })} style={{ width }}>
      {children}
    </th>
  );
}

function Body({ children }: PropsWithChildren) {
  // The footer has a border of its own.
  return <tbody className="[&>tr:last-child>td]:border-b-0">{children}</tbody>;
}

/** Grows beyond `minHeight` when a value needs more lines. */
function Row({ minHeight, children }: PropsWithChildren<{ minHeight: number }>) {
  // A table row treats its height as a minimum.
  return <tr style={{ height: minHeight }}>{children}</tr>;
}

const cell = tv({
  base: 'border-b border-divider bg-surface px-2 py-2 font-medium',
  variants: {
    /** Goes with a pinned header cell. */
    isPinned: { true: 'sticky left-0 z-1', false: '' },
  },
  defaultVariants: { isPinned: false },
});

function Cell({ isPinned, children }: PropsWithChildren<VariantProps<typeof cell>>) {
  return <td className={cell({ isPinned })}>{children}</td>;
}

/** An error or empty text instead of rows, centred in the visible width. */
function Message({ columnCount, children }: PropsWithChildren<{ columnCount: number }>) {
  return (
    <tr>
      <td colSpan={columnCount}>
        <div className="sticky left-0 flex h-24 w-[100cqw] items-center justify-center">{children}</div>
      </td>
    </tr>
  );
}

/** Stays below the scrolling rows. */
function Footer({ children }: PropsWithChildren) {
  return <div className="border-t border-shell px-2 py-2.5">{children}</div>;
}

/** Draws any table. The caller fills it with data and decides its columns. */
export const Table = { Root, Grid, Header, HeaderCell, Body, Row, Cell, Message, Footer };
