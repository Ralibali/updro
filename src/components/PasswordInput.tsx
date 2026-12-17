import { useState, type ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type' | 'id'> & { id: string }

export default function PasswordInput({ id, className, disabled, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative mt-1">
      <Input
        {...props}
        id={id}
        disabled={disabled}
        type={visible ? 'text' : 'password'}
        className={cn('rounded-xl pr-16', className)}
      />
      <button
        type="button"
        aria-label={visible ? 'Dölj lösenordet' : 'Visa lösenordet'}
        aria-controls={id}
        disabled={disabled}
        onClick={() => setVisible(value => !value)}
        className="absolute inset-y-0 right-0 min-w-14 rounded-r-xl px-3 text-sm font-medium text-foreground underline-offset-2 hover:underline focus-visible:z-10 disabled:opacity-50"
      >
        {visible ? 'Dölj' : 'Visa'}
      </button>
    </div>
  )
}
