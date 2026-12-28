import { Popover } from '@base-ui/react/popover';
import type { ReactNode } from 'react';

type TooltipProps = {
  /** Names the trigger for screen readers. */
  label: string;
  trigger: ReactNode;
  text: string;
};

/** Built on a popover, because Base UI's own tooltip does not reach touch or screen-reader users. */
export function Tooltip({ label, trigger, text }: TooltipProps) {
  return (
    <Popover.Root>
      <Popover.Trigger openOnHover delay={200} aria-label={label} className="flex rounded-badge">
        {trigger}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={6} className="z-30">
          <Popover.Popup
            initialFocus={false}
            className="max-w-64 rounded-control bg-selected px-3 py-2 text-xs text-surface shadow-card outline-none"
          >
            <Popover.Description>{text}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
