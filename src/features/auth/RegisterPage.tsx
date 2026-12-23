import { useState, type FormEvent } from 'react'
import { AlertCircleIcon, LoaderCircleIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { validateRegisterForm, type AuthFieldErrors } from './auth.validation'
import { useAuth } from './useAuth'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const errors = validateRegisterForm(email, password, confirmPassword)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const user = await register({ email: email.trim(), password })
      navigate('/login', {
        replace: true,
        state: { registeredEmail: user.email },
      })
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
        setFormError('Unable to create your account right now. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>
          </CardTitle>
          <CardDescription>
            Register with your email to save items to your cart and place orders.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {formError && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertTitle>Registration failed</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <FieldGroup>
              <Field data-invalid={Boolean(fieldErrors.email) || undefined}>
                <FieldLabel htmlFor="register-email">Email</FieldLabel>
                <Input
                  id="register-email"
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
                  aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.email && (
                  <FieldError id="register-email-error">{fieldErrors.email}</FieldError>
                )}
              </Field>

              <Field data-invalid={Boolean(fieldErrors.password) || undefined}>
                <FieldLabel htmlFor="register-password">Password</FieldLabel>
                <Input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }))
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.password) || undefined}
                  aria-describedby={
                    fieldErrors.password ? 'register-password-error' : 'register-password-hint'
                  }
                  disabled={isSubmitting}
                />
                {fieldErrors.password ? (
                  <FieldError id="register-password-error">{fieldErrors.password}</FieldError>
                ) : (
                  <FieldDescription id="register-password-hint">
                    Use at least 8 characters.
                  </FieldDescription>
                )}
              </Field>

              <Field data-invalid={Boolean(fieldErrors.confirmPassword) || undefined}>
                <FieldLabel htmlFor="register-confirm-password">Confirm password</FieldLabel>
                <Input
                  id="register-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.confirmPassword) || undefined}
                  aria-describedby={
                    fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined
                  }
                  disabled={isSubmitting}
                />
                {fieldErrors.confirmPassword && (
                  <FieldError id="register-confirm-password-error">
                    {fieldErrors.confirmPassword}
                  </FieldError>
                )}
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting && (
                <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />
              )}
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-sm text-muted-foreground">
          <span>
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              Sign in
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  )
}
