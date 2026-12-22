import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Seguimiento",
    short_name: "Seguimiento",
    description:
      "Seguimiento pastoral semanal para personas de todas las edades.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#C25934",
    lang: "es",
  };
}
