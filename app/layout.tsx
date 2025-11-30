import './globals.css';

export const metadata = {
  title: 'Nexus AI Studio',
  description: 'Enterprise AI Workflow',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="h-screen w-screen overflow-hidden bg-[#09090b] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
