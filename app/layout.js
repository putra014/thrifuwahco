import './globals.css';
import './member.css';
import Header from '../components/Header';
import Footer from '../components/Footer';

export const metadata = {
  title: 'Uwah&Co — Curated Thrift & Preloved',
  description: 'Temukan pakaian dan sepatu preloved pilihan di Uwah&Co.',
};

export default function RootLayout({ children }) {
  return <html lang="id"><body><Header />{children}<Footer /></body></html>;
}
