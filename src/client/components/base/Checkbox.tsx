import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { Check } from 'lucide-react';

type CheckboxProps = {
  /** Names it for screen readers. */
  label: string;
  isChecked: boolean;
  isDisabled?: boolean;
  onChange: () => void;
};

export function Checkbox({ label, isChecked, isDisabled = false, onChange }: CheckboxProps) {
  return (
    <BaseCheckbox.Root
      aria-label={label}
      checked={isChecked}
      disabled={isDisabled}
      onCheckedChange={onChange}
      className="flex size-4.5 cursor-pointer items-center justify-center rounded-[4px] border border-secondary bg-surface text-surface data-checked:border-selected data-checked:bg-selected data-disabled:cursor-default data-disabled:border-control data-disabled:bg-page"
    >
      <BaseCheckbox.Indicator>
        <Check aria-hidden className="size-3.5" strokeWidth={3} />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
