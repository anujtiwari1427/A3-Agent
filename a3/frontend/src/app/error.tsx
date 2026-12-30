"use client";
export default function ErrorPage({retry}:{retry:()=>void}) {
  return <main className="m-auto p-8 max-w-lg">
    <h1 className="text-2xl font-semibold">We couldn’t open this view</h1>
    <p className="my-4 text-gray-300">Try again or reopen the workspace to choose another dataset.</p>
    <button className="rounded-xl bg-violet-200 text-black px-5 py-3" onClick={retry}>Try again</button>
    <a className="ml-4 underline" href="/dashboard">Reopen workspace</a>
  </main>;
}
