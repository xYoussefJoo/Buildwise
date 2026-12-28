export function BrandMark() {
  return (
    <svg width="35" height="37" viewBox="0 0 36 36" aria-hidden="true">
      <path fill="#3459d6" d="M2 9 18 0l16 9-16 9Z" />
      <path fill="#799bfc" d="m2 14 16 9 16-9v7l-16 9L2 21Z" />
      <path fill="#3459d6" d="m2 24 16 9 16-9v4l-16 8L2 28Z" />
    </svg>
  );
}

const paths: Record<string, string> = {
  Home: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  Explore: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M16 8l-2.6 5.4L8 16l2.6-5.4Z",
  Practice: "M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16",
  Progress: "M4 20V12M11 20V5M18 20V9",
  right: "M4 12h16m-6-6 6 6-6 6",
  back: "M20 12H4m6-6-6 6 6 6",
  next: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  check: "M4 12l5 5L20 6",
  close: "M6 6l12 12M6 18L18 6",
  moon: "M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  book: "M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  time: "M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 6v6l4 2",
  goal: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0M12 12h.1",
  edit: "M4 16L16 4l4 4L8 20l-5 1ZM13 7l4 4",
  list: "M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13",
  user: "M16 8a4 4 0 1 0-8 0 4 4 0 0 0 8 0M4 21a8 7 0 0 1 16 0",
  award: "M19 9a7 7 0 1 0-14 0 7 7 0 1 0 14 0M8 15l-1 8 5-3 5 3-1-8",
  play: "M7 4l13 8-13 8Z",
};

export function Glyph({ name }: { name: string }) {
  return (
    <svg
      width="19"
      height="19"
      aria-hidden="true"
      className="ico"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name] ?? ""} />
    </svg>
  );
}
