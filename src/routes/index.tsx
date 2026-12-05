import { createFileRoute } from "@tanstack/react-router";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vehicle Logbook" },
      {
        name: "description",
        content: "A simple family car logbook for daily distance and fuel.",
      },
      { property: "og:title", content: "Vehicle Logbook" },
      {
        property: "og:description",
        content: "A simple family car logbook for daily distance and fuel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-background">
      <header className="flex min-h-16 items-center bg-primary px-5 text-primary-foreground">
        <p className="text-lg font-semibold tracking-tight">Vehicle Logbook</p>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <h1 className="text-center text-xl font-medium tracking-tight text-foreground">
          Setup in progress
        </h1>
      </main>
    </div>
  );
}
