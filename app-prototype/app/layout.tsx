import type { Metadata } from "next";
import { Noto_Sans_SC } from "next/font/google";
import "./globals.css";

const notoSans = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "翻页岛",
  description: "和墨仔一起读书",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh" className={`${notoSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <footer style={{textAlign:"center",fontSize:12,color:"#999",padding:"8px 0 16px"}}>
          <a href="https://beian.miit.gov.cn" target="_blank" rel="noopener noreferrer" style={{color:"inherit",textDecoration:"none"}}>陕ICP备20260337220号</a>
          {/* 公安备案号加在这里 */}
        </footer>
      </body>
    </html>
  );
}
