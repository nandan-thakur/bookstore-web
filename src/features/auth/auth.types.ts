export interface User {
  id: number
  email: string
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  user: User
}
