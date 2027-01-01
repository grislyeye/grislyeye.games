import { marked } from "marked";

const defaultEleventyMarkedOptions = {};

function eleventyMarked(options) {
  return {
    set: () => {},
    render: (input) => marked.parse(input)
  };
}

export default function eleventyMarkedPlugin(config) {
  config(marked);
  return {
    initArguments: {},
    configFunction: (eleventyConfig, pluginOptions = {}) => {
      const options = Object.assign(
        {},
        defaultEleventyMarkedOptions,
        pluginOptions
      );
      eleventyConfig.setLibrary("md", eleventyMarked(options));
    }
  };
}
