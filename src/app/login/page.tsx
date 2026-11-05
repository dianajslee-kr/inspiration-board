import { SignInButton } from "./sign-in-button";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold text-stone-900">Inspiration Board</h1>
        <p className="mt-2 text-sm text-stone-500">영감 보드 · Capture, connect, develop ideas</p>
        <div className="mt-8">
          <SignInButton />
        </div>
      </div>
    </main>
  );
}
