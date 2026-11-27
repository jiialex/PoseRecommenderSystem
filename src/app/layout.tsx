import "./globals.css";

export const metadata = {
  title: "POSELY AI",
  description: "Find your perfect pose and capture every moment.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
