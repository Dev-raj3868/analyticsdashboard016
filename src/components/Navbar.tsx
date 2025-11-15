import { Activity } from "lucide-react";

export const Navbar = () => {
  return (
    <nav className="border-b border-border bg-card">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Activity className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Analytics Dashboard</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            High-performance event tracking & analytics
          </p>
        </div>
      </div>
    </nav>
  );
};