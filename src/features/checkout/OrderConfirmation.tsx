import { Fragment, useEffect, useState } from 'react'
import { AlertCircleIcon, CheckCircle2Icon, RefreshCwIcon, ShoppingBagIcon } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { formatCurrency } from '@/lib/currency'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { getOrder } from './order.api'
import type { Order } from './order.types'

interface OrderLocationState {
  order?: Order
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatOrderTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp
  }
  return dateFormatter.format(date)
}

export function OrderConfirmation() {
  const { orderId } = useParams()
  const location = useLocation()
  const { accessToken, isAuthenticated, isRestoring } = useAuth()

  const parsedOrderId = Number(orderId)
  const isValidOrderId = Number.isInteger(parsedOrderId) && parsedOrderId > 0
  const locationOrder = (location.state as OrderLocationState | null)?.order
  const initialOrder =
    locationOrder && locationOrder.id === parsedOrderId ? locationOrder : null

  const [fetchedOrder, setFetchedOrder] = useState<Order | null>(null)
  const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null)
  const [completedKey, setCompletedKey] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  const requestKey = `${parsedOrderId}:${reloadCount}`
  const order =
    fetchedOrder && fetchedOrder.id === parsedOrderId ? fetchedOrder : initialOrder
  const error = errorState?.key === requestKey ? errorState.message : null
  const isLoading = Boolean(
    isValidOrderId && isAuthenticated && !order && completedKey !== requestKey,
  )

  useEffect(() => {
    if (!isValidOrderId || !isAuthenticated || !accessToken) {
      return
    }

    const controller = new AbortController()
    let active = true

    getOrder(accessToken, parsedOrderId, controller.signal)
      .then((savedOrder) => {
        if (!active) return
        setFetchedOrder(savedOrder)
        setErrorState(null)
        setCompletedKey(requestKey)
      })
      .catch((err: unknown) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) {
          return
        }
        setErrorState({
          key: requestKey,
          message:
            err instanceof Error
              ? err.message
              : 'Unable to load the order confirmation.',
        })
        setCompletedKey(requestKey)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isValidOrderId, parsedOrderId, isAuthenticated, accessToken, requestKey])

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6" aria-labelledby="order-heading">
      {!isRestoring && !isAuthenticated && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to view your order</EmptyTitle>
            <EmptyDescription>
              Order confirmations are private to your account.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link to="/login" className={buttonVariants()}>
              Sign in
            </Link>
          </EmptyContent>
        </Empty>
      )}

      {isAuthenticated && !isValidOrderId && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Invalid order reference</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>The requested order ID is not valid.</span>
            <Link to="/" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              Back to catalog
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {isAuthenticated && isValidOrderId && isLoading && !order && (
        <Card aria-busy="true" aria-live="polite">
          <span className="sr-only">Loading order confirmation...</span>
          <CardHeader className="gap-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-36" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      )}

      {isAuthenticated && isValidOrderId && error && !order && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Could not load order</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{error}</span>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadCount((count) => count + 1)}
              >
                <RefreshCwIcon data-icon="inline-start" />
                Try again
              </Button>
              <Link to="/" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Back to catalog
              </Link>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {isAuthenticated && order && (
        <Card>
          <CardHeader className="gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2Icon aria-hidden="true" className="size-6 text-primary" />
                <CardTitle>
                  <h1 id="order-heading" className="text-2xl font-semibold tracking-tight">
                    Order confirmed
                  </h1>
                </CardTitle>
              </div>
              <Badge variant="secondary" className="font-mono">
                #{order.id}
              </Badge>
            </div>
            <CardDescription>
              Placed on {formatOrderTimestamp(order.createdAt)}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col">
              {order.items.map((item, index) => (
                <Fragment key={item.bookId}>
                  {index > 0 && <Separator />}
                  <div className="flex items-start justify-between gap-4 py-3.5">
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
            </div>

            <Separator />

            <div className="flex items-center justify-between text-base font-semibold text-foreground">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(order.total)}</span>
            </div>
          </CardContent>

          <CardFooter className="justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              Thank you for your order.
            </span>
            <Link to="/" className={buttonVariants({ size: 'sm' })}>
              Continue shopping
            </Link>
          </CardFooter>
        </Card>
      )}
    </section>
  )
}
