import type { Player, LoginResponse, UpdateProfileRequest, ChangePasswordRequest, GoogleSignInResult } from '../../domain/auth/types';
import type { AuthPort } from '../../ports/authPort';
import { endpoints, request, requestVoid, requestPublic, ApiError } from './httpClient';

export const authAdapter: AuthPort = {
  async login(login: string, password: string): Promise<LoginResponse | undefined> {
    try {
      return await requestPublic<LoginResponse>(endpoints.sessions, {
        method: 'POST',
        body: JSON.stringify({ login, password }),
      });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 429)) {
        throw err;
      }
      return undefined;
    }
  },

  async signInWithGoogle(credential: string, username = '', phone = ''): Promise<GoogleSignInResult> {
    const resp = await fetch(endpoints.googleSession, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential, username, phone }),
    });
    let body: {
      errors?: Array<{ code?: string; message?: string }>;
      name?: string;
      email?: string;
    } = {};
    try {
      body = await resp.json();
    } catch {
      body = {};
    }
    if (resp.status === 422 && body.errors?.[0]?.code === 'username_required') {
      return { kind: 'username_required', name: body.name ?? '', email: body.email ?? '' };
    }
    if (!resp.ok) {
      const first = body.errors?.[0];
      throw new ApiError(resp.status, first?.code ?? 'request_failed', first?.message ?? 'Google sign-in failed');
    }
    return { kind: 'session', session: body as LoginResponse };
  },

  createProfile(
    name: string,
    phone: string,
    email: string,
    username: string,
    password: string,
    passwordConfirmation: string,
  ): Promise<Player> {
    return requestPublic<Player>(endpoints.players, {
      method: 'POST',
      body: JSON.stringify({
        name,
        phone,
        email,
        username,
        password,
        password_confirmation: passwordConfirmation,
      }),
    });
  },

  getAllPlayers(): Promise<Player[]> {
    return request<Player[]>(endpoints.players);
  },

  updateProfile(playerId: number, data: UpdateProfileRequest): Promise<Player> {
    return request<Player>(`${endpoints.players}/${playerId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  changePassword(playerId: number, data: ChangePasswordRequest): Promise<void> {
    return requestVoid(`${endpoints.players}/${playerId}/password`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
};
