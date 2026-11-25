import { ChevronRight, Home } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { generateBreadcrumbs } from "@/shared/utils/route.utils";
import { cn } from "@/lib/utils";

export function Breadcrumb() {
  const { pathname } = useLocation();
  const crumbs = generateBreadcrumbs(pathname);

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="breadcrumb" className="flex items-center text-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
      {/* Home icon */}
      <Link
        to="/dashboard"
        className="text-muted-foreground hover:text-foreground transition-colors flex items-center shrink-0 mr-1"
        title="Dashboard Home"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>

      {crumbs.map((crumb, index) => (
        <span key={index} className="flex items-center shrink-0 min-w-0">
          <ChevronRight className="w-3 h-3 mx-1 text-muted-foreground/40 shrink-0" />
          {crumb.path ? (
            <Link
              to={crumb.path}
              className="text-muted-foreground hover:text-foreground transition-colors font-medium truncate max-w-[120px] lg:max-w-[160px]"
              title={crumb.label}
            >
              {crumb.label}
            </Link>
          ) : (
            <span 
              className={cn("font-semibold text-foreground truncate max-w-[140px] lg:max-w-[200px]")}
              title={crumb.label}
            >
              {crumb.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
