import { BookOpenIcon, ShoppingCartIcon } from 'lucide-react'
import { formatCurrency } from '@/lib/currency'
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
  onAddToCart: (book: Book) => void
}

export function BookCard({ book, onAddToCart }: BookCardProps) {
  return (
    <article aria-labelledby={`book-title-${book.id}`} className="flex h-full">
      <Card className="flex w-full flex-col justify-between transition-shadow duration-200 hover:shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="mx-4 flex h-28 items-end justify-between rounded-lg border bg-muted p-4">
            <BookOpenIcon aria-hidden="true" className="size-6 text-muted-foreground" />
            <span className="font-mono text-xs text-muted-foreground">
              #{String(book.id).padStart(2, '0')}
            </span>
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
          <Button
            type="button"
            size="sm"
            aria-label={`Add ${book.title} to cart`}
            onClick={() => onAddToCart(book)}
          >
            <ShoppingCartIcon data-icon="inline-start" />
            Add to cart
          </Button>
        </CardFooter>
      </Card>
    </article>
  )
}
