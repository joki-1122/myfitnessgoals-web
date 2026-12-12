import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ReactNode } from 'react';

interface ExerciseDialogProps {
  triggerLabel: string;
  title: string;
  description?: string;
  children: ReactNode;
  onSubmit?: () => void;
  submitLabel?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerIcon?: ReactNode;
  triggerVariant?: 'default' | 'outline' | 'ghost' | 'destructive' | 'secondary' | 'link';
  triggerSize?: 'default' | 'sm' | 'lg' | 'icon';
}

export function ExerciseDialog({
  triggerLabel,
  title,
  description,
  children,
  open,
  onOpenChange,
  triggerIcon,
  triggerVariant = 'outline',
  triggerSize,
}: ExerciseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size={triggerSize} className={undefined}>
          {triggerIcon}
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader className={undefined}>
          <DialogTitle className={undefined}>{title}</DialogTitle>
          {description && (
            <DialogDescription className={undefined}>{description}</DialogDescription>
          )}
        </DialogHeader>
        <div className="grid gap-4 py-4">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
