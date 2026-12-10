import RoomView from '@/components/RoomView';
import { RoomProblem } from '@/components/screens/Online';
import { isCode } from '@/lib/online';

export const metadata = { title: 'Lagos Tycoon · Room' };

export default async function Room({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string; public?: string }> }) {
  const { code: raw } = await params;
  const { new: isNew, public: isPublic } = await searchParams;
  const code = raw.toUpperCase();
  if (!isCode(code)) return <RoomProblem error={{ t: 'error', code: 'not_found', message: 'Not found' }} code={raw.slice(0, 6)} />;
  return <RoomView code={code} create={isNew === '1'} listed={isNew === '1' && isPublic === '1'} />;
}
