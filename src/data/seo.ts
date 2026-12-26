import { designServices, devServices, education, profile, projects, type Project } from "./content";

/** What search engines and link previews read. Shared by the build and the browser. */
export const SITE = "https://www.dashcodes.studio";

export interface PageSeo {
  title: string;
  description: string;
  /** Absent on pages that should not be indexed. */
  canonical?: string;
  image: string;
  imageAlt: string;
  jsonLd: object[];
}

const HOME_TITLE = "Danish Waheed | Full Stack Developer & Graphic Designer";
const HOME_DESCRIPTION =
  "Danish Waheed is a full stack developer and graphic designer in Islamabad, Pakistan. React, Node.js and ASP.NET Core web apps, plus logo and brand design.";

/** Cuts at a word so descriptions are not chopped mid-word in results. */
function clip(text: string, max = 155) {
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[\s,;:.—–-]+$/, "")}…`;
}

const person = {
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: profile.name,
  url: `${SITE}/`,
  image: `${SITE}/og/home.jpg`,
  jobTitle: ["Full Stack Developer", "Graphic Designer"],
  description: HOME_DESCRIPTION,
  address: { "@type": "PostalAddress", addressLocality: "Islamabad", addressCountry: "PK" },
  affiliation: { "@type": "CollegeOrUniversity", name: education[0].org },
  sameAs: [profile.github, profile.linkedin, profile.fiverr],
  knowsAbout: [...devServices, ...designServices].map((service) => service.name),
};

const website = {
  "@type": "WebSite",
  "@id": `${SITE}/#website`,
  url: `${SITE}/`,
  name: profile.name,
  alternateName: "DashCodes",
  author: { "@id": person["@id"] },
};

function projectSeo(project: Project): PageSeo {
  const canonical = `${SITE}/work/${project.slug}`;
  const image = `${SITE}/og/${project.slug}.jpg`;
  return {
    title: `${project.title}: ${project.subtitle.replace(/\s*\(.*\)$/, "")} | ${profile.name}`,
    description: clip(project.summary),
    canonical,
    image,
    imageAlt: `${project.title}, a project by ${profile.name}`,
    jsonLd: [
      {
        "@type": "CreativeWork",
        "@id": `${canonical}#project`,
        name: project.title,
        headline: project.subtitle,
        description: project.summary,
        url: canonical,
        image,
        dateCreated: project.year,
        keywords: project.tech.join(", "),
        author: person,
        ...(project.liveUrl || project.repoUrl
          ? { sameAs: [project.liveUrl, project.repoUrl].filter(Boolean) }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: project.title, item: canonical },
        ],
      },
    ],
  };
}

export function seoFor(path: string): PageSeo {
  if (path === "/") {
    return {
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      canonical: `${SITE}/`,
      image: `${SITE}/og/home.jpg`,
      imageAlt: `${profile.name}, full stack developer and graphic designer`,
      jsonLd: [{ "@type": "ProfilePage", url: `${SITE}/`, mainEntity: person }, website],
    };
  }
  const project = projects.find((p) => path.replace(/\/$/, "") === `/work/${p.slug}`);
  if (project) return projectSeo(project);
  return {
    title: `Page not found | ${profile.name}`,
    description: "This page does not exist.",
    image: `${SITE}/og/home.jpg`,
    imageAlt: profile.name,
    jsonLd: [],
  };
}

/** Every page that should be in the sitemap. */
export const pages = ["/", ...projects.map((p) => `/work/${p.slug}`)];
