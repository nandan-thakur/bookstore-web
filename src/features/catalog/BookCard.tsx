import { BookOpenIcon, MinusIcon, PlusIcon, ShoppingCartIcon } from 'lucide-react'
import { MAX_ITEM_QUANTITY } from '@/features/cart/cart.types'
import { formatCurrency } from '@/lib/currency'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { Book } from './catalog.types'

interface BookCardProps {
  book: Book
  quantity?: number
  isBusy?: boolean
  onAddToCart: (book: Book) => void
  onUpdateQuantity?: (book: Book, quantity: number) => void
  onRemove?: (book: Book) => void
}

export function BookCard({
  book,
  quantity = 0,
  isBusy = false,
  onAddToCart,
  onUpdateQuantity,
  onRemove,
}: BookCardProps) {
  const isInCart = quantity > 0
  const isAtMaxQuantity = quantity >= MAX_ITEM_QUANTITY

  const handleDecrement = () => {
    if (quantity <= 1) {
      if (onRemove) {
        onRemove(book)
      } else {
        onUpdateQuantity?.(book, 0)
      }
      return
    }
    onUpdateQuantity?.(book, quantity - 1)
  }

  return (
    <article aria-labelledby={`book-title-${book.id}`} className="flex h-full">
      <Card className="flex w-full flex-col justify-between transition-shadow duration-200 hover:shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="mx-4 flex h-28 items-end justify-between rounded-lg border bg-muted p-4">
            <BookOpenIcon aria-hidden="true" className="size-6 text-muted-foreground" />
            <div className="flex items-center gap-2">
              {isInCart && (
                <Badge variant="secondary" className="tabular-nums">
                  {quantity} in cart
                </Badge>
              )}
              <span className="font-mono text-xs text-muted-foreground">
                #{String(book.id).padStart(2, '0')}
              </span>
            </div>
          </div>

          <CardHeader>
            <CardTitle>
              <h2 id={`book-title-${book.id}`} className="text-balance">
                {book.title}
              </h2>
            </CardTitle>
            <CardDescription>{book.author}</CardDescription>
          </CardHeader>
        </div>

        <CardContent className="sr-only">
          Price: {formatCurrency(book.price)}
        </CardContent>

        <CardFooter className="mt-auto justify-between gap-3">
          <span className="text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(book.price)}
          </span>

          {isInCart ? (
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={`Quantity for ${book.title}`}
            >
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Decrease quantity of ${book.title}`}
                disabled={isBusy}
                onClick={handleDecrement}
              >
                <MinusIcon />
              </Button>
              <span
                aria-live="polite"
                className="min-w-7 text-center text-sm font-semibold tabular-nums text-foreground"
              >
                {quantity}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Increase quantity of ${book.title}`}
                title={
                  isAtMaxQuantity
                    ? `Maximum ${MAX_ITEM_QUANTITY} per book`
                    : undefined
                }
                disabled={isBusy || isAtMaxQuantity}
                onClick={() => onUpdateQuantity?.(book, quantity + 1)}
              >
                <PlusIcon />
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              aria-label={`Add ${book.title} to cart`}
              disabled={isBusy}
              onClick={() => onAddToCart(book)}
            >
              <ShoppingCartIcon data-icon="inline-start" />
              Add to cart
            </Button>
          )}
        </CardFooter>
      </Card>
    </article>
  )
}
