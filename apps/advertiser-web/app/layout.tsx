import './styles.css';
import './workflow.css';
import { Providers } from './providers';
export const metadata = { title: 'RidesAds Advertiser', description: 'Location-aware campaign management' };
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en"><body><Providers>{children}</Providers></body></html>; }
