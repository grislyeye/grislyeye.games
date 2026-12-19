import YAML from "yaml";
import { WebC } from "@11ty/webc";

const customElement = /[a-z]+-\S+/g;

export default function extension() {
  return {
    async: true,
    async walkTokens(token) {
      if (
        token.type !== "code" ||
        !token.lang ||
        !customElement.test(token.lang)
      )
        return;

      const yaml = YAML.parse(token.text);
      const attributes = Object.keys(yaml)
        .map((key) => `${key}="${yaml[key]}"`)
        .join(" ");

      const webc = new WebC();
      webc.defineComponents("_components/**/*.webc");
      webc.setContent(`<${token.lang} ${attributes}></${token.lang}>`);
      const render = await webc.compile();
      token.type = "html";
      token.text = render.html;
    }
  };
}
