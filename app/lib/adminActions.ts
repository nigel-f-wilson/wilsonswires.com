'use server';

import { redirect } from 'next/navigation';
import { checkAdminCredentials, endAdminSession, startAdminSession } from '@/app/lib/adminAuth';

export interface AdminLoginState {
  error?: string;
  email?: string;
}

export async function adminLogin(previousState: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');
  if (!checkAdminCredentials(email, password)) {
    // Slows down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: 'That email and password do not match.', email };
  }
  await startAdminSession();
  redirect('/admin');
}

export async function adminLogout(): Promise<void> {
  await endAdminSession();
  redirect('/admin/login');
}
