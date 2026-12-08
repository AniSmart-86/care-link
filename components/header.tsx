import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import {
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  User,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./logoutButton";
import BrandLogo from "./brandLogo";

const Header = async () => {
  const user = await getCurrentUser();

  return (
    <header className="fixed top-0 w-full bg-background/85 backdrop-blur-md border-b border-emerald-950/40 supports-backdrop-filter:bg-background/70 z-50">
      <nav className="container mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        {/* Brand Logo & Explore */}
        <div className="flex items-center gap-4 sm:gap-6">
          <BrandLogo href="/" size="md" />

          <Link
            href="/doctors"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-emerald-400 font-medium transition-colors"
          >
            <Stethoscope className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Find Doctors</span>
            <span className="sm:hidden">Doctors</span>
          </Link>
        </div>

        {/* Right Nav Items */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link href={"/admin"}>
                  <Button
                    className="items-center gap-1.5 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400 text-xs px-2.5 sm:px-3"
                    variant="outline"
                    size="sm"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span className="hidden sm:inline">Admin Dashboard</span>
                    <span className="sm:hidden">Admin</span>
                  </Button>
                </Link>
              )}

              {user.role === "DOCTOR" && (
                <Link href={"/doctor"}>
                  <Button
                    className="items-center gap-1.5 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400 text-xs px-2.5 sm:px-3"
                    variant="outline"
                    size="sm"
                  >
                    <Stethoscope className="w-4 h-4" />
                    <span className="hidden sm:inline">Doctor Dashboard</span>
                    <span className="sm:hidden">Dashboard</span>
                  </Button>
                </Link>
              )}

              {user.role === "PATIENT" && (
                <Link href={"/patient"}>
                  <Button
                    className="items-center gap-1.5 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400 font-medium text-xs px-2.5 sm:px-3"
                    variant="outline"
                    size="sm"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span className="hidden sm:inline">Patient Portal</span>
                    <span className="sm:hidden">Portal</span>
                  </Button>
                </Link>
              )}

              {user.role === "UNASSIGNED" && (
                <Link href={"/onboarding"}>
                  <Button
                    className="items-center gap-1.5 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400 text-xs px-2.5 sm:px-3"
                    variant="outline"
                    size="sm"
                  >
                    <User className="w-4 h-4" />
                    <span>Onboarding</span>
                  </Button>
                </Link>
              )}

              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-emerald-900/40 text-xs text-muted-foreground">
                <div className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-700/40 flex items-center justify-center text-emerald-400 font-bold">
                  {user.name?.[0]?.toUpperCase() || "U"}
                </div>
                <span className="max-w-25 truncate text-white font-medium">{user.name}</span>
              </div>

              <LogoutButton />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="text-xs text-gray-300 hover:text-white px-2.5 sm:px-3">
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3 sm:px-4 shadow-sm"
              >
                <Link href="/sign-up">Sign Up</Link>
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
