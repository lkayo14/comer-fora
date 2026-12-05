import { Suspense } from "react";
import { ConsumerNavigation } from "@/shared/ui/consumer-navigation";
import { PrototypeFooterNotice } from "@/shared/ui/prototype-notice";

export default function ConsumerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense
        fallback={
          <header className="sticky top-0 z-30 h-16 border-b border-border/80 bg-cream/90" />
        }
      >
        <ConsumerNavigation />
      </Suspense>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PrototypeFooterNotice />
    </div>
  );
}
