"use client";
import Link from "next/link";
import StarBorder from "@/components/react-bits/StarBorder";
export default function HomeCTA() {
  return <StarBorder as={Link} href="/login" color="#F5B83D" trailColor="#E8467C" backgroundColor="#12233F" borderColor="#F5B83D66" radius={999} thickness={2} duration={4} className="mt-5 px-8 py-3 font-semibold">Sign in to get started</StarBorder>;
}
