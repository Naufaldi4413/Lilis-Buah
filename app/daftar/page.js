import AuthForm from '@/components/AuthForm';
import { currentUser, isAdmin } from '@/lib/auth';
import { redirect } from 'next/navigation';
export const dynamic = 'force-dynamic';
export default async function Page() {
  // sudah login: langsung ke dasbor (admin) atau akun (pembeli), tidak perlu mengisi lagi
  if (await isAdmin()) redirect('/admin');
  if (await currentUser()) redirect('/akun');
  return <AuthForm mode="register" />;
}
