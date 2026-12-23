import { BookOpenIcon, LogOutIcon, ShoppingCartIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { useCart } from '@/features/cart/useCart'

export function Header() {
  const { user, isAuthenticated, isRestoring, logout } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-2.5 rounded-md text-base font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpenIcon aria-hidden="true" className="size-4" />
          </span>
          <span>Bookstore</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex min-w-0 items-center gap-2">
          <Link to="/" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            Catalog
          </Link>

          {!isRestoring && isAuthenticated && user && (
            <>
              <Link to="/orders" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Orders
              </Link>
              <Link
                to="/cart"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                aria-label={
                  itemCount > 0
                    ? `Cart (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`
                    : 'Cart'
                }
              >
                <ShoppingCartIcon data-icon="inline-start" />
                <span>Cart</span>
                {itemCount > 0 && (
                  <Badge variant="secondary" className="tabular-nums">
                    {itemCount > 99 ? '99+' : itemCount}
                  </Badge>
                )}
              </Link>
              <span
                className="hidden max-w-44 truncate text-sm text-muted-foreground md:inline"
                title={user.email}
              >
                {user.email}
              </span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOutIcon data-icon="inline-start" />
                Sign out
              </Button>
            </>
          )}

          {!isRestoring && !isAuthenticated && (
            <>
              <Link to="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Sign in
              </Link>
              <Link to="/register" className={buttonVariants({ size: 'sm' })}>
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
