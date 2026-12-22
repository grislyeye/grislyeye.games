import YAML from "yaml";
import { WebC } from "@11ty/webc";

function isCustomElementCodeBlack(token) {
  return token.type === "code" && token.lang && /[a-z]+-\S+/g.test(token.lang);
}

const webc = new WebC();

export default function extension(config) {
  config(webc);

  return {
    async: true,
    async walkTokens(token) {
      if (!isCustomElementCodeBlack(token)) return;

      const yaml = YAML.parse(token.text);
      const attributes = Object.keys(yaml)
        .map((key) => `${key}="${yaml[key]}"`)
        .join(" ");

      const component = `<${token.lang} ${attributes}></${token.lang}>`;
      const html = await compileComponent(component);
      token.lang = undefined;
      token.type = "html";
      token.text = html;
    }
  };
}

async function compileComponent(component) {
  console.log(component);
  webc.setContent(component);
  const render = await webc.compile();
  return render.html;
}
