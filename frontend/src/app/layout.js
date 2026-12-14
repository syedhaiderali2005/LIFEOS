import './globals.css';

export const metadata = {
  title: 'LifeOS 15 — Personal Life Intelligence',
  description: 'A responsive personal life workspace for goals, tasks, projects, habits and intelligent planning.'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#080b15'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
