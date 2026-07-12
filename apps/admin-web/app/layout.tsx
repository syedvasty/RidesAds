import '../../advertiser-web/app/styles.css';
import '../../advertiser-web/app/workflow.css';
import './admin-workflow.css';
import { Providers } from './providers';
export const metadata={title:'RidesAds Admin',description:'Platform operations'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><Providers>{children}</Providers></body></html>}
