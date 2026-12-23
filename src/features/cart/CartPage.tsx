import { Fragment, useState } from 'react'
import { AlertCircleIcon, RefreshCwIcon, ShoppingCartIcon, XIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { ApiError } from '@/lib/api'
import { formatCurrency } from '@/lib/currency'
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { CartItemRow } from './CartItemRow'
import { useCart } from './useCart'

function CartSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <span className="sr-only">Loading cart...</span>
      <Card>
        <CardContent className="flex flex-col gap-5 py-6">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-8 w-28" />
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-28" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-6 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

export function CartPage() {
  const { isAuthenticated, isRestoring } = useAuth()
  const { cart, itemCount, isLoading, error, refreshCart, updateItem, removeItem } = useCart()
  const [busyBookIds, setBusyBookIds] = useState<ReadonlySet<number>>(() => new Set())
  const [actionError, setActionError] = useState<string | null>(null)

  const setBookBusy = (bookId: number, busy: boolean) => {
    setBusyBookIds((prev) => {
      const next = new Set(prev)
      if (busy) {
        next.add(bookId)
      } else {
        next.delete(bookId)
      }
      return next
    })
  }

  const formatCartError = (err: unknown, fallback: string): string => {
    if (err instanceof ApiError && err.status === 401) {
      return 'Your session expired. Please sign in again.'
    }
    return err instanceof Error ? err.message : fallback
  }

  const handleUpdateQuantity = async (bookId: number, quantity: number) => {
    setBookBusy(bookId, true)
    setActionError(null)
    try {
      await updateItem(bookId, quantity)
    } catch (err) {
      setActionError(formatCartError(err, 'Unable to update item quantity.'))
    } finally {
      setBookBusy(bookId, false)
    }
  }

  const handleRemove = async (bookId: number) => {
    setBookBusy(bookId, true)
    setActionError(null)
    try {
      await removeItem(bookId)
    } catch (err) {
      setActionError(formatCartError(err, 'Unable to remove item from cart.'))
    } finally {
      setBookBusy(bookId, false)
    }
  }

  const handleRetry = () => {
    setActionError(null)
    void refreshCart().catch(() => {})
  }

  return (
    <section className="flex flex-col gap-8" aria-labelledby="cart-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1
            id="cart-heading"
            className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            Shopping cart
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Review items and adjust quantities before placing your order.
          </p>
        </div>

        {isAuthenticated && cart && cart.items.length > 0 && (
          <Badge variant="secondary" className="self-start sm:self-auto">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </Badge>
        )}
      </div>

      <Separator />

      {!isRestoring && !isAuthenticated && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingCartIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to view your cart</EmptyTitle>
            <EmptyDescription>
              Your shopping cart is saved to your account.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link to="/login" className={buttonVariants()}>
              Sign in
            </Link>
          </EmptyContent>
        </Empty>
      )}

      {(isRestoring || (isAuthenticated && isLoading && !cart)) && <CartSkeleton />}

      {isAuthenticated && error && !cart && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Could not load cart</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCwIcon data-icon="inline-start" />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Cart update failed</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Dismiss error"
              onClick={() => setActionError(null)}
            >
              <XIcon />
            </Button>
          </AlertAction>
        </Alert>
      )}

      {isAuthenticated && cart && cart.items.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingCartIcon />
            </EmptyMedia>
            <EmptyTitle>Your cart is empty</EmptyTitle>
            <EmptyDescription>
              Explore the catalog to add books to your cart.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link to="/" className={buttonVariants()}>
              Browse books
            </Link>
          </EmptyContent>
        </Empty>
      )}

      {isAuthenticated && cart && cart.items.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardContent className="flex flex-col divide-y-0 py-1">
              {cart.items.map((item, index) => (
                <Fragment key={item.bookId}>
                  {index > 0 && <Separator />}
                  <CartItemRow
                    item={item}
                    isBusy={busyBookIds.has(item.bookId)}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemove={handleRemove}
                  />
                </Fragment>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Order summary</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Items</span>
                <span className="tabular-nums">{itemCount}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-base font-semibold text-foreground">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(cart.total)}</span>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Link to="/checkout" className={buttonVariants({ className: 'w-full' })}>
                Proceed to checkout
              </Link>
              <Link to="/" className={buttonVariants({ variant: 'outline', className: 'w-full' })}>
                Continue browsing
              </Link>
            </CardFooter>
          </Card>
        </div>
      )}
    </section>
  )
}
