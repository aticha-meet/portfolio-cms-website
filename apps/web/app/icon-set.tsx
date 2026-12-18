import type { Section } from "../../../shared/model";
const icons = {
  experience: (
    <>
      <path d="M7 6V3h6v3M2 6h16v11H2z" fill="#ff9519" />
      <path d="M2 10h16M8 10h4v2H8z" fill="#ffdb55" />
    </>
  ),
  projects: (
    <>
      <path d="M3 4h14v11H3z" fill="#ff991a" />
      <path d="M1 15h18v2H1z" fill="#ffdb55" />
      <path d="M6 7h4M6 9h2" stroke="#fff" />
    </>
  ),
  activities: (
    <>
      <path d="M5 5H2v4h2v2h3m8-6h3v4h-2v2h-3M10 12v4M6 17h8" />
      <path d="M5 3h10v7h-2v2H7v-2H5z" fill="#ffb01c" />
      <path stroke="#fff" d="M8 5v3" />
    </>
  ),
  about: (
    <>
      <path d="M10 18v-8H5V8H3V4h5v2h2v5h5V9h2V4h-5v2h-2" fill="#70cf51" />
    </>
  ),
  contact: (
    <>
      <path d="M2 4h16v12H2z" fill="#ff991a" />
      <path d="M2 5l8 6 8-6" />
    </>
  ),
};
export default function PixelIcon({ name }: { name: Section }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      stroke="#111"
      strokeWidth="1.4"
      fill="none"
      shapeRendering="crispEdges"
    >
      {icons[name]}
    </svg>
  );
}
