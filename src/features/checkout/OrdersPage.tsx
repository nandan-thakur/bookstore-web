import { Fragment, useEffect, useState } from 'react'
import { AlertCircleIcon, ChevronRightIcon, RefreshCwIcon, ShoppingBagIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { formatCurrency } from '@/lib/currency'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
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
import { getOrders } from './order.api'
import type { Order } from './order.types'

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

function getOrderItemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}

export function OrdersPage() {
  const { accessToken, isAuthenticated, isRestoring } = useAuth()
  const [ordersState, setOrdersState] = useState<{ key: string; data: Order[] } | null>(null)
  const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  const requestKey = `${accessToken ?? ''}:${reloadCount}`
  const orders = isAuthenticated && ordersState?.key === requestKey ? ordersState.data : null
  const error = isAuthenticated && errorState?.key === requestKey ? errorState.message : null
  const isLoading = Boolean(isRestoring || (isAuthenticated && !orders && !error))

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      return
    }

    const controller = new AbortController()
    let active = true

    getOrders(accessToken, controller.signal)
      .then((data) => {
        if (!active) return
        setOrdersState({ key: requestKey, data })
        setErrorState(null)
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
              : 'Unable to load your orders right now.',
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isAuthenticated, accessToken, requestKey])

  return (
    <section className="flex flex-col gap-8" aria-labelledby="orders-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1
            id="orders-heading"
            className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            Orders
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Past orders placed with your account, newest first.
          </p>
        </div>

        {orders && orders.length > 0 && (
          <Badge variant="secondary" className="self-start sm:self-auto">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </Badge>
        )}
      </div>

      <Separator />

      {!isRestoring && !isAuthenticated && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to view your orders</EmptyTitle>
            <EmptyDescription>
              Your order history is private to your account.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link to="/login" state={{ from: '/orders' }} className={buttonVariants()}>
              Sign in
            </Link>
          </EmptyContent>
        </Empty>
      )}

      {isLoading && (
        <Card aria-busy="true" aria-live="polite">
          <span className="sr-only">Loading orders...</span>
          <CardContent className="flex flex-col gap-4 py-6">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-44" />
                </div>
                <Skeleton className="h-5 w-20" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {isAuthenticated && error && !orders && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Could not load orders</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadCount((count) => count + 1)}
            >
              <RefreshCwIcon data-icon="inline-start" />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isAuthenticated && orders && orders.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon />
            </EmptyMedia>
            <EmptyTitle>No orders yet</EmptyTitle>
            <EmptyDescription>
              Orders you place will appear here with their saved snapshots.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link to="/" className={buttonVariants()}>
              Browse books
            </Link>
          </EmptyContent>
        </Empty>
      )}

      {isAuthenticated && orders && orders.length > 0 && (
        <Card>
          <CardContent className="flex flex-col py-1">
            {orders.map((order, index) => {
              const itemCount = getOrderItemCount(order)
              return (
                <Fragment key={order.id}>
                  {index > 0 && <Separator />}
                  <Link
                    to={`/orders/${order.id}`}
                    className="flex items-center justify-between gap-4 rounded-md px-2 py-4 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-foreground">
                          Order #{order.id}
                        </span>
                        <Badge variant="secondary" className="tabular-nums">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {formatOrderTimestamp(order.createdAt)}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        {formatCurrency(order.total)}
                      </span>
                      <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                    </div>
                  </Link>
                </Fragment>
              )
            })}
          </CardContent>
        </Card>
      )}
    </section>
  )
}
