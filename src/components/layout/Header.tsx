import { BookOpenIcon, LogOutIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'

export function Header() {
  const { user, isAuthenticated, isRestoring, logout } = useAuth()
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
              <span
                className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline"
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
