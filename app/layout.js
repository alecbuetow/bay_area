import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata = {
  title: "Is It the Bay Area?",
  description: "Vote on which California cities actually count as the Bay Area.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
