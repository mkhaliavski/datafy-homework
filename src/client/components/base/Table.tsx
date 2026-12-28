import type { MouseEvent, PropsWithChildren } from 'react';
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
    /** Stays at the left while the other columns scroll sideways. For the first columns. */
    isPinned: { true: 'z-3', false: 'z-2' },
  },
  defaultVariants: { isPinned: false },
});

type PinOffset = {
  /** The width of the pinned columns before this one, in pixels. They need a `minWidth`. */
  pinOffset?: number;
};

type HeaderCellProps = PropsWithChildren<VariantProps<typeof headerCell>> &
  PinOffset & {
    /** Of the whole column, such as "24%". */
    width: string;
    /** In pixels. Otherwise a column may shrink to its content when the table is too wide. */
    minWidth?: number;
  };

function HeaderCell({ isPinned, pinOffset = 0, width, minWidth, children }: HeaderCellProps) {
  return (
    <th
      scope="col"
      className={headerCell({ isPinned })}
      style={{ width, minWidth, left: isPinned ? pinOffset : undefined }}
    >
      {children}
    </th>
  );
}

function Body({ children }: PropsWithChildren) {
  // The footer has a border of its own.
  return <tbody className="[&>tr:last-child>td]:border-b-0">{children}</tbody>;
}

type RowProps = PropsWithChildren<{
  minHeight: number;
  /** The row was clicked outside its controls. For the mouse only, so a control must do the same. */
  onClick?: () => void;
}>;

/** Grows beyond `minHeight` when a value needs more lines. */
function Row({ minHeight, onClick, children }: RowProps) {
  function handleClick({ target, currentTarget }: MouseEvent<HTMLTableRowElement>) {
    // React also passes on clicks in popups that the row opened, which are elsewhere on the page.
    if (!(target instanceof Element) || !currentTarget.contains(target)) return;
    if (!target.closest('button, [role=checkbox]')) onClick?.();
  }

  return (
    // A table row treats its height as a minimum.
    <tr
      style={{ height: minHeight }}
      className={onClick && 'cursor-pointer'}
      onClick={onClick && handleClick}
    >
      {children}
    </tr>
  );
}

const cell = tv({
  base: 'border-b border-divider bg-surface px-2 py-2 font-medium',
  variants: {
    /** Goes with a pinned header cell. */
    isPinned: { true: 'sticky z-1', false: '' },
  },
  defaultVariants: { isPinned: false },
});

type CellProps = PropsWithChildren<VariantProps<typeof cell>> & PinOffset;

function Cell({ isPinned, pinOffset = 0, children }: CellProps) {
  return (
    <td className={cell({ isPinned })} style={{ left: isPinned ? pinOffset : undefined }}>
      {children}
    </td>
  );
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
