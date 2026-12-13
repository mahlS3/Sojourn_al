import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import SignOut from "./SignOut";

export default async function Account() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  return (
    <main className="mx-auto grid min-h-screen max-w-md place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-3xl">Hi, {session.user.name}</h1>
        <p className="mt-2 opacity-75">Your shelf is empty for now — the scrapbook editor is on its way.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/#templates" className="rounded-full border px-5 py-2">Templates</Link>
          <SignOut />
        </div>
      </div>
    </main>
  );
}
