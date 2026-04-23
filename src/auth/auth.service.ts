import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { generateAccessToken } from './utils/jwt.util';
import { generateRefreshToken, hashToken } from './utils/token.util';

@Injectable()
export class AuthService {
  constructor(@Inject('SUPABASE_CLIENT') private supabase: any) {}

  // Called AFTER OTP verification
  async loginAfterOtp(user: any) {
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
    });

    const refreshToken = generateRefreshToken();
    const tokenHash = hashToken(refreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const { error } = await this.supabase.from('auth_refresh_tokens').insert({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
      revoked: false,
    });

    if (error) {
      throw new UnauthorizedException('Failed to store refresh token');
    }

    return {
      accessToken,
      refreshToken,
    };
  }

  // REFRESH TOKEN FLOW
  async refreshToken(rawToken: string) {
    const tokenHash = hashToken(rawToken);

    const { data, error } = await this.supabase
      .from('auth_refresh_tokens')
      .select('*')
      .eq('token_hash', tokenHash)
      .eq('revoked', false)
      .single();

    if (error || !data) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (new Date(data.expires_at) < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // get user role
    const { data: user, error: userError } = await this.supabase
      .from('users')
      .select('id, role')
      .eq('id', data.user_id)
      .single();

    if (userError || !user) {
      throw new UnauthorizedException('User not found');
    }

    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role, // correct role
    });

    return { accessToken };
  }

  // LOGOUT
  async logout(rawToken: string) {
    const tokenHash = hashToken(rawToken);

    await this.supabase
      .from('auth_refresh_tokens')
      .update({ revoked: true })
      .eq('token_hash', tokenHash);
  }
}
