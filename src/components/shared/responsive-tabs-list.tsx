"use client";

import { TabsList } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export function ResponsiveTabsList({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="no-scrollbar max-w-full overflow-x-auto">
      <TabsList
        className={cn(
          "inline-flex h-10 w-max shrink-0 flex-nowrap items-center justify-start gap-1",
          className
        )}
      >
        {children}
      </TabsList>
    </div>
  );
}
