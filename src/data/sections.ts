/** Page sections in order, for the side index. */
export const sections = [
  { label: "Home", href: "#top" },
  { label: "Experience", href: "#experience" },
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "About", href: "#about" },
  { label: "Stack", href: "#stack" },
  { label: "Education", href: "#education" },
  { label: "Contact", href: "#contact" },
];

/** The few that also appear in the navbar. */
export const navLinks = sections.filter((s) => ["#top", "#experience", "#work", "#services"].includes(s.href));
