import "@fontsource/ibm-plex-sans-thai/700.css";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "./style.css";
export const metadata = { title: "Portfolio CMS" };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
