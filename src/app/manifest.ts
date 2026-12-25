import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BimbelKids OS",
    short_name: "BimbelKids",
    description: "Sistem manajemen bimbel anak-anak ramah orang tua, tentor, dan siswa.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8fa",
    theme_color: "#0d7a8a",
    icons: [],
  };
}
