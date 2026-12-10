import { JoinScreen } from '@/components/screens/Online';

export const metadata = { title: 'Lagos Tycoon · Join a game' };

export default async function Join({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return <JoinScreen initialCode={code ?? ''} />;
}
