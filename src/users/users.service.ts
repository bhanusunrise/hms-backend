import { Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE USER
  async createUser(dto: any) {
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const { data, error } = await this.supabase
      .from('users')
      .insert({
        ...dto,
        password: hashedPassword,
      })
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 GET ALL USERS
  async getUsers() {
    const { data, error } = await this.supabase
      .from('users')
      .select('id, name, email, role, created_at'); // ❗ exclude password

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 GET SINGLE USER
  async getUserById(id: number) {
    const { data, error } = await this.supabase
      .from('users')
      .select('id, name, email, role, created_at')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 UPDATE USER
  async updateUser(id: number, dto: any) {
    let updatedData = { ...dto };

    // Encrypt password if updating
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

  // 🔹 DELETE USER
  async deleteUser(id: number) {
    const { error } = await this.supabase
      .from('users')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return { message: 'User deleted successfully' };
  }
}