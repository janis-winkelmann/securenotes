import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse bg-accent/10 dark:bg-accent/5",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton } 