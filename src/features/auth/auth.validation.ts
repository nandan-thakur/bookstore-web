export interface AuthFieldErrors {
  email?: string
  password?: string
  confirmPassword?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(email: string): string | undefined {
  const trimmed = email.trim()
  if (!trimmed || !EMAIL_PATTERN.test(trimmed) || trimmed.length > 254) {
    return 'Enter a valid email address.'
  }
  return undefined
}

export function validateLoginForm(email: string, password: string): AuthFieldErrors {
  const errors: AuthFieldErrors = {}
  const emailError = validateEmail(email)
  if (emailError) {
    errors.email = emailError
  }
  if (!password) {
    errors.password = 'Enter your password.'
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or fewer.'
  }
  return errors
}

export function validateRegisterForm(
  email: string,
  password: string,
  confirmPassword: string,
): AuthFieldErrors {
  const errors: AuthFieldErrors = {}
  const emailError = validateEmail(email)
  if (emailError) {
    errors.email = emailError
  }
  if (!password || password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or fewer.'
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }
  return errors
}
