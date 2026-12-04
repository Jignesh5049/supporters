import { getChromeViewer } from '@/dal/chrome';
import { Header } from './Header';

/** Reads the session and business ownership on the server for the header. */
export async function HeaderWithSession() {
  const viewer = await getChromeViewer();
  return <Header viewer={viewer} />;
}
