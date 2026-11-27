import { SignedOut, SignInButton, SignUpButton, SignedIn, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import {
  Calendar,
  Coins,
  CreditCard,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  User,
} from "lucide-react";
import { createUser } from "@/lib/createuser";
import { allocateCredits } from "@/actions/credits";
import { Badge } from "./ui/badge";

const Header = async () => {
  const user = await createUser();
  if (user?.role === "PATIENT") {
    await allocateCredits({ user: { ...user, transactions: [] } });
  }

  return (
    <header className="fixed top-0 w-full bg-background/85 backdrop-blur-md border-b border-emerald-950/40 supports-[backdrop-filter]:bg-background/70 z-50">
      <nav className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand Logo & Explore Links */}
        <div className="flex items-center gap-6">
          <Link href={"/"} className="flex items-center gap-2">
            <Image
              src="/doclink-img.png"
              alt="DocLink Logo"
              width={90}
              height={40}
              className="h-9 w-auto object-contain"
              priority
            />
          </Link>

          <Link
            href="/doctors"
            className="hidden md:inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-emerald-400 font-medium transition-colors"
          >
            <Stethoscope className="h-3.5 w-3.5" />
            Find Doctors
          </Link>
        </div>

        {/* Right Nav Action Items */}
        <div className="flex items-center space-x-3">
          <SignedIn>
            {user?.role === "ADMIN" && (
              <Link href={"/admin"}>
                <Button
                  className="hidden sm:inline-flex items-center gap-2 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400"
                  variant="outline"
                  size="sm"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Dashboard
                </Button>

                <Button
                  className="sm:hidden w-9 h-9 p-0 text-emerald-400"
                  variant="ghost"
                  size="icon"
                >
                  <ShieldCheck className="h-4 w-4" />
                </Button>
              </Link>
            )}

            {user?.role === "DOCTOR" && (
              <Link href={"/doctor"}>
                <Button
                  className="hidden sm:inline-flex items-center gap-2 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400"
                  variant="outline"
                  size="sm"
                >
                  <Stethoscope className="w-4 h-4" />
                  Doctor Dashboard
                </Button>

                <Button
                  className="sm:hidden w-9 h-9 p-0 text-emerald-400"
                  variant="ghost"
                  size="icon"
                >
                  <Stethoscope className="h-4 w-4" />
                </Button>
              </Link>
            )}

            {user?.role === "PATIENT" && (
              <Link href={"/patient"}>
                <Button
                  className="hidden sm:inline-flex items-center gap-2 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400 font-medium"
                  variant="outline"
                  size="sm"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Patient Dashboard
                </Button>

                <Button
                  className="sm:hidden w-9 h-9 p-0 text-emerald-400"
                  variant="outline"
                  size="icon"
                >
                  <LayoutDashboard className="h-4 w-4" />
                </Button>
              </Link>
            )}

            {user?.role === "UNASSIGNED" && (
              <Link href={"/onboarding"}>
                <Button
                  className="hidden sm:inline-flex items-center gap-2 border-emerald-800/40 hover:bg-emerald-950/40 text-emerald-400"
                  variant="outline"
                  size="sm"
                >
                  <User className="w-4 h-4" />
                  Complete Onboarding
                </Button>

                <Button
                  className="sm:hidden w-9 h-9 p-0 text-emerald-400"
                  variant="ghost"
                  size="icon"
                >
                  <User className="h-4 w-4" />
                </Button>
              </Link>
            )}

            <UserButton afterSignOutUrl="/" />
          </SignedIn>

          {/* Credits / Pricing Badge */}
          {(!user || user?.role === "PATIENT") && (
            <Link href={user ? "/patient?tab=credits" : "/pricing"}>
              <Badge
                variant={"outline"}
                className="cursor-pointer h-9 bg-emerald-900/30 hover:bg-emerald-900/50 border-emerald-700/40 px-3 py-1 flex items-center gap-1.5 transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 text-xs font-semibold">
                  {user && user?.role === "PATIENT" ? (
                    <>
                      {user.creadits}{" "}
                      <span className="text-[10px] font-normal text-muted-foreground">Credits</span>
                    </>
                  ) : (
                    "Pricing"
                  )}
                </span>
              </Badge>
            </Link>
          )}

          <SignedOut>
            <SignInButton mode="modal">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-gray-300 hover:text-white"
              >
                Sign In
              </Button>
            </SignInButton>

            <SignUpButton mode="modal">
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-4 shadow-sm"
              >
                Sign Up
              </Button>
            </SignUpButton>
          </SignedOut>
        </div>
      </nav>
    </header>
  );
};

export default Header;
