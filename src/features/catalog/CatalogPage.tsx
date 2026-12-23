import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircleIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
  RefreshCwIcon,
  XIcon,
} from 'lucide-react'
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader } from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_PAGE_SIZE, getBooks } from './catalog.api'
import type { Book, BookPage } from './catalog.types'
import { BookCard } from './BookCard'

export interface CatalogNotice {
  title: string
  description: string
  variant?: 'default' | 'destructive'
  actionLabel?: string
  onAction?: () => void
}

interface CatalogPageProps {
  page?: number
  onPageChange?: (page: number) => void
  pageSize?: number
  cartQuantities?: ReadonlyMap<number, number>
  busyBookIds?: ReadonlySet<number>
  onAddToCart?: (book: Book) => void
  onUpdateQuantity?: (book: Book, quantity: number) => void
  onRemoveFromCart?: (book: Book) => void
  notice?: CatalogNotice | null
  onDismissNotice?: () => void
}

type CatalogStatus = 'loading' | 'success' | 'error'

function CatalogSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      <span className="sr-only">Loading books...</span>
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="flex flex-col gap-4">
          <Skeleton className="mx-4 h-28 rounded-lg" />
          <CardHeader className="gap-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardFooter className="justify-between">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-7 w-24" />
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}

export function CatalogPage({
  page: controlledPage,
  onPageChange,
  pageSize = DEFAULT_PAGE_SIZE,
  cartQuantities,
  busyBookIds,
  onAddToCart,
  onUpdateQuantity,
  onRemoveFromCart,
  notice: controlledNotice,
  onDismissNotice,
}: CatalogPageProps) {
  const [localPage, setLocalPage] = useState(0)
  const [bookPage, setBookPage] = useState<BookPage | null>(null)
  const [status, setStatus] = useState<CatalogStatus>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [localNotice, setLocalNotice] = useState<CatalogNotice | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  const page = controlledPage !== undefined ? controlledPage : localPage
  const activeNotice = controlledNotice !== undefined ? controlledNotice : localNotice
  const dismissNotice = onDismissNotice ?? (() => setLocalNotice(null))

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    getBooks({ page, size: pageSize, signal: controller.signal })
      .then((result) => {
        if (!active) return
        setBookPage(result)
        setErrorMessage(null)
        setStatus('success')
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) {
          return
        }
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load the book catalog right now.'
        setErrorMessage(message)
        setStatus('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [page, pageSize, reloadCount])

  const changePage = useCallback(
    (nextPage: number) => {
      if (nextPage === page) {
        return
      }
      setStatus('loading')
      setErrorMessage(null)
      if (controlledNotice === undefined) {
        setLocalNotice(null)
      }
      if (onPageChange) {
        onPageChange(nextPage)
      } else {
        setLocalPage(nextPage)
      }
    },
    [page, controlledNotice, onPageChange],
  )

  const handleRetry = useCallback(() => {
    setStatus('loading')
    setErrorMessage(null)
    setReloadCount((count) => count + 1)
  }, [])

  const handleAddToCart = useCallback(
    (book: Book) => {
      if (onAddToCart) {
        onAddToCart(book)
        return
      }
      setLocalNotice({
        title: 'Sign in required',
        description: `Sign in to add "${book.title}" to your cart.`,
      })
    },
    [onAddToCart],
  )

  const books = bookPage?.items ?? []
  const totalItems = bookPage?.totalItems ?? 0
  const totalPages = bookPage?.totalPages ?? 0
  const rangeStart = totalItems === 0 ? 0 : page * (bookPage?.size ?? pageSize) + 1
  const rangeEnd = Math.min(totalItems, rangeStart + books.length - 1)

  return (
    <section className="flex flex-col gap-8" aria-labelledby="catalog-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1
            id="catalog-heading"
            className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            Book catalog
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Curated software engineering classics ready to browse and order.
          </p>
        </div>

        {status === 'success' && (
          <Badge variant="secondary" className="self-start sm:self-auto">
            {totalItems} {totalItems === 1 ? 'book' : 'books'}
          </Badge>
        )}
      </div>

      <Separator />

      {activeNotice && (
        <Alert
          variant={activeNotice.variant}
          role={activeNotice.variant === 'destructive' ? 'alert' : 'status'}
        >
          {activeNotice.variant === 'destructive' ? <AlertCircleIcon /> : <InfoIcon />}
          <AlertTitle>{activeNotice.title}</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{activeNotice.description}</span>
            {activeNotice.actionLabel && activeNotice.onAction && (
              <Button type="button" size="sm" onClick={activeNotice.onAction}>
                {activeNotice.actionLabel}
              </Button>
            )}
          </AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Dismiss notice"
              onClick={dismissNotice}
            >
              <XIcon />
            </Button>
          </AlertAction>
        </Alert>
      )}

      {status === 'loading' && <CatalogSkeleton />}

      {status === 'error' && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Could not load books</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{errorMessage ?? 'Unable to load the book catalog right now.'}</span>
            <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCwIcon data-icon="inline-start" />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {status === 'success' && books.length === 0 && totalItems > 0 && page > 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenIcon />
            </EmptyMedia>
            <EmptyTitle>Page out of range</EmptyTitle>
            <EmptyDescription>
              There are {totalItems} books in the catalog, across {totalPages}{' '}
              {totalPages === 1 ? 'page' : 'pages'}.
            </EmptyDescription>
          </EmptyHeader>
          <Button type="button" onClick={() => changePage(0)}>
            Go to first page
          </Button>
        </Empty>
      )}

      {status === 'success' && books.length === 0 && (totalItems === 0 || page === 0) && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenIcon />
            </EmptyMedia>
            <EmptyTitle>No books available</EmptyTitle>
            <EmptyDescription>
              The catalog is currently empty. Check back soon for new titles.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {status === 'success' && books.length > 0 && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                quantity={cartQuantities?.get(book.id) ?? 0}
                isBusy={busyBookIds?.has(book.id) ?? false}
                onAddToCart={handleAddToCart}
                onUpdateQuantity={onUpdateQuantity}
                onRemove={onRemoveFromCart}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <>
              <Separator />
              <nav
                aria-label="Catalog pagination"
                className="flex flex-col items-center justify-between gap-4 sm:flex-row"
              >
                <p className="text-sm text-muted-foreground tabular-nums">
                  Showing {rangeStart}–{rangeEnd} of {totalItems} books
                </p>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!bookPage?.hasPrevious}
                    onClick={() => changePage(page - 1)}
                  >
                    <ChevronLeftIcon data-icon="inline-start" />
                    Previous
                  </Button>

                  {Array.from({ length: totalPages }, (_, index) => (
                    <Button
                      key={index}
                      type="button"
                      variant={index === page ? 'default' : 'outline'}
                      size="icon-sm"
                      aria-label={`Page ${index + 1}`}
                      aria-current={index === page ? 'page' : undefined}
                      disabled={index === page}
                      onClick={() => changePage(index)}
                    >
                      {index + 1}
                    </Button>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!bookPage?.hasNext}
                    onClick={() => changePage(page + 1)}
                  >
                    Next
                    <ChevronRightIcon data-icon="inline-end" />
                  </Button>
                </div>
              </nav>
            </>
          )}
        </div>
      )}
    </section>
  )
}
