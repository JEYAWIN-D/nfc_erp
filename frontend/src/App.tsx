import { useState, useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { AppProviders } from "@/app/providers";
import { AppRouter } from "@/routes";
import { LoadingScreen } from "@/shared/components/LoadingScreen";
import { ErrorBoundary } from "@/shared/components/ErrorBoundary";

export default function App() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Show loading screen on app start
    const timer = setTimeout(() => setIsLoading(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AppProviders>
      <BrowserRouter>
        {/* Premium loading screen on app init */}
        <LoadingScreen isVisible={isLoading} />
        <ErrorBoundary>
          {!isLoading && <AppRouter />}
        </ErrorBoundary>
      </BrowserRouter>
    </AppProviders>
  );
}
