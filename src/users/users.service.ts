import { Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service';
import { generatePassword } from '../common/utils/password.generator';
import { generateOtp } from '../common/utils/otp.generator';
import { StorageService } from '../storage/storage.service';
import { BadRequestException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service'; // ✅ ADD


@Injectable()
export class UsersService {
  [x: string]: any;
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
    private readonly mailService: MailService,
    private readonly storageService: StorageService,
    private readonly authService: AuthService, // ✅ ADD
  ) {}

    // 🔥 UPLOAD PROFILE PICTURE
  async uploadProfilePicture(userId: number, file: Express.Multer.File) {
    const filePath = await this.storageService.uploadFile(
      'profile_pictures',
      file,
    );

    await this.supabase
      .from('users')
      .update({ profile_picture: filePath })
      .eq('id', userId);

    const url = this.storageService.getPublicUrl(
      'profile_pictures',
      filePath,
    );

    return {
      message: 'Profile picture uploaded',
      path: filePath,
      url,
    };
  }




async createUser(dto: any) {
  // 🔹 1. Check if email already exists
  const { data: existingUser, error: checkError } = await this.supabase
    .from('users')
    .select('id')
    .eq('email', dto.email)
    .maybeSingle();

  if (checkError) throw new Error(checkError.message);

  if (existingUser) {
    throw new BadRequestException('Email already exists');
  }

  // 🔹 2. Check total users
  const { count, error: countError } = await this.supabase
    .from('users')
    .select('*', { count: 'exact', head: true });

  if (countError) throw new Error(countError.message);

  // 🔥 3. Force first user to be admin
  const role = count === 0 ? 'admin' : dto.role;

  // 🔹 4. Generate password
  const plainPassword = generatePassword();
  const hashedPassword = await bcrypt.hash(plainPassword, 10);

  // 🔹 5. Insert user
  const { data, error } = await this.supabase
    .from('users')
    .insert({
      ...dto,
      role,
      password: hashedPassword,
    })
    .select()
    .single();

  if (error) {
    // 🔥 Handle DB-level unique constraint (backup safety)
    if (error.message.includes('duplicate key')) {
      throw new BadRequestException('Email already exists');
    }
    throw new Error(error.message);
  }

  // 🔹 6. Send email
  await this.mailService.sendPasswordEmail(
    dto.email,
    dto.name,
    plainPassword,
  );

  return data;
}

  // 🔥 LOGIN (EMAIL + PASSWORD → SEND OTP)
  async login(email: string, password: string) {
    const { data: user, error } = await this.supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      throw new Error('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      throw new Error('Invalid email or password');
    }

    // 🔥 invalidate old OTPs
    await this.supabase
      .from('user_otps')
      .update({ is_used: true })
      .eq('user_id', user.id);

    const otp = generateOtp();
    const hashedOtp = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.supabase.from('user_otps').insert({
      user_id: user.id,
      otp: hashedOtp,
      expires_at: expiresAt.toISOString(),
    });

    await this.mailService.sendOtpEmail(user.email, otp);

    return { message: 'OTP sent for login' };
  }

  /// 🔥 VERIFY LOGIN OTP
async verifyLoginOtp(email: string, otp: string) {
  const { data: user } = await this.supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (!user) throw new Error('User not found');

  const { data: otpRecord } = await this.supabase
    .from('user_otps')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_used', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!otpRecord) throw new Error('OTP not found');

  if (new Date() > new Date(otpRecord.expires_at)) {
    throw new Error('OTP expired');
  }

  const isMatch = await bcrypt.compare(otp, otpRecord.otp);

  if (!isMatch) throw new Error('Invalid OTP');

  // ✅ Mark OTP as used
  await this.supabase
    .from('user_otps')
    .update({ is_used: true })
    .eq('id', otpRecord.id);

  // 🔐 Generate tokens
  const { accessToken, refreshToken } =
    await this.authService.loginAfterOtp(user);

  // ✅ RETURN EVERYTHING (IMPORTANT)
  return {
    message: 'Login successful',
    accessToken,
    refreshToken, // 👈 controller needs this for cookie
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

  // 🔹 REQUEST OTP (password reset)
  async requestPasswordReset(email: string) {
    const { data: user, error } = await this.supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      throw new Error('User not found');
    }

    await this.supabase
      .from('user_otps')
      .update({ is_used: true })
      .eq('user_id', user.id);

    const otp = generateOtp();
    const hashedOtp = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.supabase.from('user_otps').insert({
      user_id: user.id,
      otp: hashedOtp,
      expires_at: expiresAt.toISOString(),
    });

    await this.mailService.sendOtpEmail(user.email, otp);

    return { message: 'OTP sent to email' };
  }

  // 🔹 VERIFY OTP (password reset)
  async verifyOtp(email: string, otp: string) {
    const { data: user } = await this.supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (!user) throw new Error('User not found');

    const { data: otpRecord } = await this.supabase
      .from('user_otps')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_used', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!otpRecord) throw new Error('OTP not found');

    if (new Date() > new Date(otpRecord.expires_at)) {
      throw new Error('OTP expired');
    }

    const isMatch = await bcrypt.compare(otp, otpRecord.otp);

    if (!isMatch) throw new Error('Invalid OTP');

    await this.supabase
      .from('user_otps')
      .update({ is_used: true })
      .eq('id', otpRecord.id);

    return { message: 'OTP verified' };
  }

  // 🔹 RESET PASSWORD
  async resetPassword(email: string, newPassword: string) {
    const { data: user } = await this.supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (!user) throw new Error('User not found');

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('id', user.id);

    return { message: 'Password reset successful' };
  }

    /**
 * Fetch users with optional search, sorting, and pagination.
 * Maintains backward compatibility when parameters are not provided.
 */
async getUsers(params?: {
  q?: string;
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}) {
  const {
    q,
    limit = 50,
    offset = 0,
    orderBy = 'created_at',
    orderDir = 'desc',
  } = params || {};

  let query = this.supabase
    .from('users')
    .select('*', { count: 'exact' });

  /**
   * Apply search using case-insensitive matching across relevant fields.
   */
  if (q && q.trim() !== '') {
  const search = `%${q.trim()}%`;

  query = query.or(
    `name.ilike.${search},email.ilike.${search}`
  );
}

  /**
   * Validate sortable columns to prevent invalid queries.
   */
  /**
 * Apply safe sorting with fallback column.
 */
const allowedSortColumns = ['id', 'name', 'email', 'created_at'];

const safeOrderBy = allowedSortColumns.includes(orderBy || '')
  ? orderBy!
  : 'created_at';

query = query.order(safeOrderBy, {
  ascending: orderDir === 'asc',
});

  /**
   * Apply pagination only when values are provided.
   */
  if (limit !== undefined && offset !== undefined) {
    query = query.range(offset, offset + limit - 1);
  }

  const { data, count, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  /**
   * Always return consistent response format.
   */
  return {
    count: count ?? 0,
    data: data ?? [],
  };
}

    async getUserById(id: number) {
  if (!id || isNaN(id)) {
    throw new Error('Invalid ID passed to getUserById');
  }

  const { data, error } = await this.supabase
    .from('users')
    .select('id, name, email, role')
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new Error('User not found');
  }

  return data;
}

  async updateUser(id: number, dto: any) {
    let updatedData = { ...dto };

    if (dto.password) {
      updatedData.password = await bcrypt.hash(dto.password, 10);
    }

    const { data, error } = await this.supabase
      .from('users')
      .update(updatedData)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  async deleteUser(id: number) {
  // 🔹 1. Get the user
  const { data: user, error: userError } = await this.supabase
    .from('users')
    .select('id, role')
    .eq('id', id)
    .single();

  if (userError || !user) {
    throw new Error('User not found');
  }

  // 🔹 2. Count users
  const { count: totalUsers, error: countError } = await this.supabase
    .from('users')
    .select('*', { count: 'exact', head: true });

  if (countError) throw new Error(countError.message);

  if (totalUsers === 1) {
    throw new Error('Cannot delete the only user in the system');
  }

  // 🔹 3. Count admins
  const { count: totalAdmins, error: adminError } = await this.supabase
    .from('users')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'admin');

  if (adminError) throw new Error(adminError.message);

  if (user.role === 'admin' && totalAdmins === 1) {
    throw new Error('Cannot delete the last admin user');
  }

  // 🔥 4. DELETE DEPENDENCIES FIRST (FIX)
  const { error: tokenError } = await this.supabase
    .from('auth_refresh_tokens')
    .delete()
    .eq('user_id', id);

  if (tokenError) throw new Error(tokenError.message);

  // 🔥 (Optional safety — even though OTP already has cascade)
  const { error: otpError } = await this.supabase
    .from('user_otps')
    .delete()
    .eq('user_id', id);

  if (otpError) throw new Error(otpError.message);

  // 🔹 5. Delete user
  const { error } = await this.supabase
    .from('users')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);

  return { message: 'User deleted successfully' };
}

async updateProfile(userId: number, data: { name?: string }) {
  // 🔹 Validate
  if (!data.name) {
    throw new Error('Name is required');
  }

  // 🔹 Update user
  const { data: updatedUser, error } = await this.supabase
    .from('users')
    .update({
      name: data.name,
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return updatedUser;
}

async findById(id: number) {
  const { data, error } = await this.supabase
    .from('users')
    .select('id, name, email, role')
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new Error('User not found');
  }

  return data;
}
}