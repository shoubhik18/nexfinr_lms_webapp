'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Code Lab disabled — requires external Code Compiler service.
// import { CodeLabPlayground } from '@/components/codeLab/CodeLabPlayground';

export default function LearnerCodeLabPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/learner/dashboard');
  }, [router]);

  return null;

  // return (
  //   <div className="mx-auto max-w-[1400px]">
  //     <CodeLabPlayground />
  //   </div>
  // );
}
