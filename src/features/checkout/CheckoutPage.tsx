import { Fragment, useState } from 'react'
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  ShoppingBagIcon,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { useCart } from '@/features/cart/useCart'
import { ApiError } from '@/lib/api'
import { formatCurrency } from '@/lib/currency'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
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
import { placeOrder } from './order.api'

function CheckoutSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <span className="sr-only">Loading order review...</span>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

export function CheckoutPage() {
  const { accessToken, isAuthenticated, isRestoring } = useAuth()
  const { cart, itemCount, isLoading, error, refreshCart, clearCart } = useCart()
  const navigate = useNavigate()
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handlePlaceOrder = async () => {
    if (!accessToken) {
      return
    }
    setIsPlacingOrder(true)
    setSubmitError(null)
    try {
      const order = await placeOrder(accessToken)
      clearCart()
      navigate(`/orders/${order.id}`, {
        replace: true,
        state: { order },
      })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setSubmitError('Your session expired. Please sign in again.')
        return
      }
      if (err instanceof ApiError && err.status === 400) {
        void refreshCart().catch(() => {})
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to place your order right now. Please try again.',
      )
    } finally {
      setIsPlacingOrder(false)
    }
  }

  return (
    <section className="flex flex-col gap-8" aria-labelledby="checkout-heading">
      <div className="flex flex-col gap-1.5">
        <h1
          id="checkout-heading"
          className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Checkout
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Review your order summary and confirm when you are ready.
        </p>
      </div>

      <Separator />

      {!isRestoring && !isAuthenticated && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to complete checkout</EmptyTitle>
            <EmptyDescription>
              Sign in to review your cart and place an order.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link to="/login" className={buttonVariants()}>
              Sign in
            </Link>
          </EmptyContent>
        </Empty>
      )}

      {(isRestoring || (isAuthenticated && isLoading && !cart)) && <CheckoutSkeleton />}

      {isAuthenticated && error && !cart && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Could not load order review</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refreshCart().catch(() => {})}
            >
              <RefreshCwIcon data-icon="inline-start" />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isAuthenticated && cart && cart.items.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon />
            </EmptyMedia>
            <EmptyTitle>Your cart is empty</EmptyTitle>
            <EmptyDescription>
              Add books to your cart before proceeding to checkout.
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
        <div className="flex flex-col gap-6">
          {submitError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Checkout failed</AlertTitle>
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            <Card>
              <CardHeader>
                <CardTitle>Order review</CardTitle>
                <CardDescription>
                  Prices and totals are calculated on the server when your order is placed.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col">
                {cart.items.map((item, index) => (
                  <Fragment key={item.bookId}>
                    {index > 0 && <Separator />}
                    <div className="flex items-start justify-between gap-4 py-4">
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-medium text-foreground">{item.title}</span>
                        <span className="text-sm text-muted-foreground">{item.author}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {item.quantity} × {formatCurrency(item.unitPrice)}
                        </span>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {formatCurrency(item.subtotal)}
                      </span>
                    </div>
                  </Fragment>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Confirm order</CardTitle>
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
                <Button
                  type="button"
                  className="w-full"
                  disabled={isPlacingOrder}
                  onClick={handlePlaceOrder}
                >
                  {isPlacingOrder && (
                    <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />
                  )}
                  {isPlacingOrder ? 'Placing order...' : 'Place order'}
                </Button>
                <Link
                  to="/cart"
                  className={buttonVariants({ variant: 'outline', className: 'w-full' })}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Back to cart
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>
      )}
    </section>
  )
}
