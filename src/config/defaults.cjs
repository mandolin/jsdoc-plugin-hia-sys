"use strict";

const DEFAULT_CONFIG = Object.freeze({
  mode: "standalone",
  metadataKey: "hia",
  microPlugins: [
    "code-fragment",
    "source-link",
    "source-preview",
    "doc-i18n",
    "doclet-normalizer",
    "hia-ir-exporter",
    "diagnostics"
  ],
  source: {
    basePath: "",
    mode: "all",
    link: {
      enabled: false,
      rootUrl: "",
      openMode: "same-tab"
    },
    preview: {
      enabled: false,
      defaultExpanded: false,
      rangeStrategy: "parser-js",
      contextLines: 0,
      maxLines: 80,
      maxScanLines: 40
    },
    references: {
      enabled: true,
      defaultExpanded: false
    }
  },
  i18n: {
    enabled: true,
    defaultLocale: "zh-CN",
    fallbackLocale: "zh-CN",
    locales: ["zh-CN"],
    mode: "runtimeSwitch",
    resourceBasePath: "",
    resources: []
  },
  /**
   * @lang zh-CN
   * 声明交给 standalone renderer 的中性呈现偏好；JPHS 只传递 metadata，不拥有页面、源码 reader 或皮肤实现。
   *
   * @lang en
   * Declares neutral presentation preferences handed to a standalone renderer; JPHS carries metadata and owns no page,
   * source-reader, or skin implementation.
   */
  presentation: {
    pageMode: "multi-page",
    sourceMode: "fetch",
    fallbackPolicy: "none"
  },
  diagnostics: {
    throwOnError: false
  },
  integration: {
    enabled: true,
    outputFile: ""
  },
  /** @lang zh-CN 独立源码映射默认关闭，须由宿主显式启用。 @lang en Independent source maps are off by default and require explicit host opt-in. */
  docSourceMap: { enabled: false }
});

function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function mergeConfig(...sources) {
  const result = {};

  for (const source of sources) {
    if (!isPlainObject(source)) {
      continue;
    }

    for (const [key, value] of Object.entries(source)) {
      if (isPlainObject(value) && isPlainObject(result[key])) {
        result[key] = mergeConfig(result[key], value);
      } else if (isPlainObject(value)) {
        result[key] = mergeConfig(value);
      } else if (Array.isArray(value)) {
        result[key] = value.slice();
      } else {
        result[key] = value;
      }
    }
  }

  return result;
}

function readJsdocEnvConfig() {
  try {
    const env = require("jsdoc/env");
    const conf = env && env.conf ? env.conf : {};
    const opts = conf.opts || {};

    return mergeConfig(
      conf.hia,
      conf["jsdoc-plugin-hia-sys"],
      conf["@mandolin/jsdoc-plugin-hia-sys"],
      opts.hia,
      opts["jsdoc-plugin-hia-sys"],
      opts["@mandolin/jsdoc-plugin-hia-sys"]
    );
  } catch (_error) {
    return {};
  }
}

/**
 * @lang zh-CN 加载本轮 JSDoc 配置，拒绝未知的集成写入版本。
 * @lang en Loads this JSDoc invocation's config and rejects unknown integration writer versions.
 */
function loadConfig(overrides) {
  const config = mergeConfig(DEFAULT_CONFIG, readJsdocEnvConfig(), overrides);
  const version = config.integration?.contractVersion;
  if (version !== undefined && version !== "0.1.0" && version !== "0.2.0") {
    throw new TypeError("Unsupported JSDoc integration writer version.");
  }
  return config;
}

module.exports = {
  DEFAULT_CONFIG,
  loadConfig,
  mergeConfig
};
