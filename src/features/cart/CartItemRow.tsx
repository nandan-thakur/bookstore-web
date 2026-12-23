import { MinusIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { formatCurrency } from '@/lib/currency'
import { Button } from '@/components/ui/button'
import { MAX_ITEM_QUANTITY, type CartItem } from './cart.types'

interface CartItemRowProps {
  item: CartItem
  isBusy: boolean
  onUpdateQuantity: (bookId: number, quantity: number) => void
  onRemove: (bookId: number) => void
}

export function CartItemRow({
  item,
  isBusy,
  onUpdateQuantity,
  onRemove,
}: CartItemRowProps) {
  const isAtMaxQuantity = item.quantity >= MAX_ITEM_QUANTITY

  return (
    <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="truncate text-base font-medium text-foreground">{item.title}</h2>
        <p className="text-sm text-muted-foreground">{item.author}</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatCurrency(item.unitPrice)} each
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
        <div className="flex items-center gap-1.5" role="group" aria-label={`Quantity for ${item.title}`}>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={`Decrease quantity of ${item.title}`}
            disabled={isBusy || item.quantity <= 1}
            onClick={() => onUpdateQuantity(item.bookId, item.quantity - 1)}
          >
            <MinusIcon />
          </Button>

          <span
            aria-live="polite"
            className="min-w-8 text-center text-sm font-medium tabular-nums text-foreground"
          >
            {item.quantity}
          </span>

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={`Increase quantity of ${item.title}`}
            title={
              isAtMaxQuantity
                ? `Maximum ${MAX_ITEM_QUANTITY} per book`
                : undefined
            }
            disabled={isBusy || isAtMaxQuantity}
            onClick={() => onUpdateQuantity(item.bookId, item.quantity + 1)}
          >
            <PlusIcon />
          </Button>
        </div>

        {isAtMaxQuantity && (
          <span className="text-xs text-muted-foreground">
            Max {MAX_ITEM_QUANTITY}
          </span>
        )}

        <span className="min-w-20 text-right text-sm font-semibold tabular-nums text-foreground">
          {formatCurrency(item.subtotal)}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${item.title} from cart`}
          disabled={isBusy}
          onClick={() => onRemove(item.bookId)}
        >
          <Trash2Icon />
        </Button>
      </div>
    </div>
  )
}
