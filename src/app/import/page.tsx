// Import: Instagram saved-posts export + bulk notes.
import { AppNav } from "@/components/app-nav";
import { ImportForms } from "./import-forms";

export default function ImportPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <AppNav active="settings" />
      <h1 className="mb-3 text-lg font-semibold text-stone-900">Import</h1>
      <ImportForms />
    </main>
  );
}
