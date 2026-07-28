import './styles.css';
import './product-configurator.css';
import type { Metadata } from 'next';

import { NavigationGuardProvider } from '../components/ui/navigation-guard';

export const metadata: Metadata = {
  title: 'ОКРЫЛЯЕТ',
  description:
    'Стеклопластиковые крылья и автомобильные обвесы собственного производства.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <NavigationGuardProvider>{children}</NavigationGuardProvider>
      </body>
    </html>
  );
}
