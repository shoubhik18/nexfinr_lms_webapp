import { redirect } from 'next/navigation';

export default function EnrollmentsRedirect() {
  redirect('/admin/courses');
}
