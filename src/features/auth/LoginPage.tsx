import { useState, type FormEvent } from 'react'
import { AlertCircleIcon, CheckCircle2Icon, LoaderCircleIcon } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '@/lib/api'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { validateLoginForm, type AuthFieldErrors } from './auth.validation'
import { useAuth } from './useAuth'

interface LoginLocationState {
  registeredEmail?: string
  from?: string
  notice?: string
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? null) as LoginLocationState | null

  const [email, setEmail] = useState(state?.registeredEmail ?? '')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const errors = validateLoginForm(email, password)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      navigate(state?.from ?? '/', { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.problem?.errors) {
          setFieldErrors({
            email: error.problem.errors.email,
            password: error.problem.errors.password,
          })
        }
        setFormError(error.message)
      } else {
        setFormError('Unable to sign in right now. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6">
      {state?.registeredEmail && (
        <Alert role="status">
          <CheckCircle2Icon />
          <AlertTitle>Account created</AlertTitle>
          <AlertDescription>
            Sign in with your new email and password to start shopping.
          </AlertDescription>
        </Alert>
      )}

      {state?.notice && !state?.registeredEmail && (
        <Alert role="status">
          <AlertDescription>{state.notice}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          </CardTitle>
          <CardDescription>
            Access your bookstore account and manage your shopping cart.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {formError && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertTitle>Sign in failed</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field data-invalid={Boolean(fieldErrors.email) || undefined}>
                <FieldLabel htmlFor="login-email">Email</FieldLabel>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="reader@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }))
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.email) || undefined}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.email && (
                  <FieldError id="login-email-error">{fieldErrors.email}</FieldError>
                )}
              </Field>

              <Field data-invalid={Boolean(fieldErrors.password) || undefined}>
                <FieldLabel htmlFor="login-password">Password</FieldLabel>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }))
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.password) || undefined}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.password && (
                  <FieldError id="login-password-error">{fieldErrors.password}</FieldError>
                )}
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting && (
                <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />
              )}
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-sm text-muted-foreground">
          <span>
            New to Bookstore?{' '}
            <Link
              to="/register"
              className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              Create an account
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  )
}
