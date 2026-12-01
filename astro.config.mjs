// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import react from "@astrojs/react";

// GitHub Pages project site: https://rizkymaulana-dev.github.io/portofolio-v2/
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const base = isGitHubPages ? "/portofolio-v2" : "";

// Markdown keeps base-less absolute paths (/images, /blog, ...). Prefix them so
// content images and links resolve under the GitHub Pages base as well.
function rehypePrefixBase() {
  /** @param {any} node */
  const walk = (node) => {
    if (node.type === "element") {
      for (const attr of ["src", "href"]) {
        const value = node.properties?.[attr];
        if (
          typeof value === "string" &&
          value.startsWith("/") &&
          !value.startsWith("//") &&
          base &&
          !value.startsWith(base + "/")
        ) {
          node.properties[attr] = base + value;
        }
      }
    }
    node.children?.forEach(walk);
  };
  /** @param {any} tree */
  return (tree) => walk(tree);
}

// https://astro.build/config
export default defineConfig({
  site: "https://rizkymaulana-dev.github.io",
  base: isGitHubPages ? "/portofolio-v2" : "/",
  integrations: [react()],
  markdown: { rehypePlugins: [rehypePrefixBase] },
  vite: {
    plugins: [tailwindcss()],
    server: {
      proxy: {
        "/api": "http://127.0.0.1:8787",
        "/uploads": "http://127.0.0.1:8787",
      },
    },
    preview: {
      proxy: {
        "/api": "http://127.0.0.1:8787",
        "/uploads": "http://127.0.0.1:8787",
      },
    },
    optimizeDeps: {
      include: ["motion/react", "lucide-react"],
    },
  },
});