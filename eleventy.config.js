import { DateTime } from "luxon";
import esbuild from "esbuild";

import eleventyMarked from "./_lib/11ty-marked-plugin.js";
import markedExtendedAlert from "@fsegurai/marked-extended-alert";
import { gfmHeadingId } from "marked-gfm-heading-id";
import markedWebcCodeBlock from "./_lib/webc-code-block-marked.js";

import pluginRss from "@11ty/eleventy-plugin-rss";
import pluginBundle from "@11ty/eleventy-plugin-bundle";
import { EleventyHtmlBasePlugin } from "@11ty/eleventy";

import pluginSitemap from "@quasibit/eleventy-plugin-sitemap";
import pluginLit from "@lit-labs/eleventy-plugin-lit";
import pluginSEO from "eleventy-plugin-seo";
import pluginGoogleFonts from "eleventy-google-fonts";

import path from "path";
import { exec } from "node:child_process";

import parseChat from "./_lib/chat.js";

import pluginImages from "./eleventy.config.images.js";
import metadata from "./_data/metadata.js";

const ENVIRONMENT = process.env.BUILD_ENVIRONMENT;

export default async (eleventyConfig) => {
  eleventyConfig.addPlugin(
    eleventyMarked((marked) => {
      marked.use(markedExtendedAlert({ template: `<aside>{content}</aside>` }));
      marked.use(gfmHeadingId());
      marked.use(
        markedWebcCodeBlock((webc) => {
          webc.defineComponents("_components/**/*.webc");
          webc.setHelper("capitalizeFirstLetter", (text) => {
            return text.charAt(0).toUpperCase() + text.slice(1);
          });
        })
      );
    })
  );

  eleventyConfig.addPassthroughCopy({
    "./public/": "/"
  });

  eleventyConfig.addWatchTarget("content/**/*.{svg,webp,png,jpeg,manifest}");
  eleventyConfig.addWatchTarget("content/**/*.csv");

  eleventyConfig
    .on("afterBuild", () => {
      return esbuild.build({
        entryPoints: [
          "node_modules/@lit-labs/ssr-client/lit-element-hydrate-support.js"
        ],
        bundle: true,
        outfile:
          "_site/vendor/@lit-labs/ssr-client/lit-element-hydrate-support.js"
      });
    })
    .on("eleventy.after", async () => {
      if (ENVIRONMENT === "development") {
        await exec("npm run test:lint:quick", (error, stdout, stderr) => {
          console.log(stdout);
          console.error(stderr);
        });
      }
    });

  eleventyConfig.on("afterBuild", () => {
    return esbuild.build({
      entryPoints: ["_components/my-components.js"],
      bundle: true,
      outfile: "_site/bundle/my-components.js"
    });
  });

  eleventyConfig.addWatchTarget("_components/**/*.js");
  eleventyConfig.addWatchTarget("_components/**/*.webc");

  // App plugins
  eleventyConfig.addPlugin(pluginImages);
  eleventyConfig.addPlugin(pluginLit, {
    componentModules: [
      "_components/my-hero.js",
      "_components/my-nav.js",
      "_components/my-preview.js",
      "_components/my-section.js",
      "_components/my-page.js",
      "_components/my-product.js",
      "_components/my-button.js"
    ]
  });
  eleventyConfig.addPlugin(pluginSitemap, {
    sitemap: {
      hostname: metadata.url
    }
  });
  eleventyConfig.addPlugin(pluginSEO, {
    title: metadata.title,
    description: metadata.description,
    url: "",
    author: metadata.author.name,
    twitter: "grislyeye",
    image: "/images/logo.svg",
    options: {
      imageWithBaseUrl: true
    }
  });
  eleventyConfig.addPlugin(pluginGoogleFonts);
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addCollection("publishedPosts", (collectionApi) => {
    return collectionApi
      .getFilteredByTags("posts")
      .filter((post) => !post.data.tags.includes("drafts"));
  });

  eleventyConfig.addCollection("canonical", (collectionApi) => {
    return collectionApi
      .getAll()
      .filter((page) => !page.data.tags || !page.data.tags.includes("drafts"))
      .filter((page) => page.data.redirectTo === undefined);
  });

  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);
  eleventyConfig.addPlugin(pluginBundle);

  // Production dependencies
  eleventyConfig.addPassthroughCopy({
    "node_modules/@webcomponents/template-shadowroot":
      "vendor/@webcomponents/template-shadowroot",
    "node_modules/lit": "vendor/lit",
    "node_modules/@lit": "vendor/@lit",
    "node_modules/lit-element": "vendor/lit-element",
    "node_modules/lit-html": "vendor/lit-html",
    "node_modules/vellum-dice": "vendor/vellum-dice",
    "node_modules/vellum-monster": "vendor/vellum-monster",
    "node_modules/vellum-random-table": "vendor/vellum-random-table"
  });

  eleventyConfig.addFilter("excludeTags", (posts, tags) => {
    return posts.filter(
      (post) => !post.data.tags.some((tag) => tags.includes(tag))
    );
  });

  eleventyConfig.addPassthroughCopy("content/**/*.{jpg,png,webp}");

  eleventyConfig.addFilter("readableDate", (dateObj, format, zone) => {
    return DateTime.fromJSDate(dateObj, { zone: zone || "utc" }).toFormat(
      format || "dd LLLL yyyy"
    );
  });

  eleventyConfig.addFilter("htmlDateString", (dateObj) => {
    return DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("yyyy-LL-dd");
  });

  eleventyConfig.addNunjucksFilter("limit", (arr, limit) =>
    arr.slice(0, limit)
  );

  function featuredFirst(a, b) {
    if (!a.data.tags.includes("featured") && b.data.tags.includes("featured")) {
      return -1;
    }

    if (a.data.tags.includes("featured") && !b.data.tags.includes("featured")) {
      return 1;
    }

    return 0;
  }

  eleventyConfig.addNunjucksFilter("featured", (arr) =>
    arr.sort(featuredFirst)
  );

  eleventyConfig.addShortcode("backwardSupportPermalinkStem", (page) => {
    return path.dirname(page.filePathStem);
  });

  eleventyConfig.addShortcode("renderChatLog", (page, file) => {
    const fullPath = path.join(path.dirname(page.inputPath), file);
    return parseChat(fullPath);
  });

  eleventyConfig.addPassthroughCopy({ "./robots.txt": "./robots.txt" });

  eleventyConfig.setServerOptions({
    domDiff: false
  });

  return {
    templateFormats: ["md", "njk", "html", "liquid"],

    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",

    dir: {
      input: "content",
      includes: "../_includes",
      data: "../_data",
      output: "_site"
    },

    pathPrefix: "/"
  };
};
