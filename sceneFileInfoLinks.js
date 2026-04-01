"use strict";

(() => {
  if (!window.PluginApi?.patch || !window.PluginApi?.React) {
    return;
  }
  if (
    !window.PluginApi.components?.Icon ||
    !window.PluginApi.libraries?.FontAwesomeSolid?.faCopy ||
    !window.PluginApi.libraries?.FontAwesomeSolid?.faDownload ||
    !window.PluginApi.hooks?.useToast
  ) {
    console.error(
      "sceneFileInfoLinks: missing required dependencies (Icon, faCopy, faDownload, useToast)"
    );
    return;
  }

  const sceneFileInfoLinksConfig = {};
  try {
    const sceneFileInfoLinksConfigRequest = new XMLHttpRequest();
    sceneFileInfoLinksConfigRequest.open("POST", "/graphql", false);
    sceneFileInfoLinksConfigRequest.setRequestHeader(
      "Content-Type",
      "application/json"
    );
    sceneFileInfoLinksConfigRequest.send(
      JSON.stringify({
        query: "query Configuration { configuration { plugins } }",
      })
    );
    if (
      sceneFileInfoLinksConfigRequest.status >= 200 &&
      sceneFileInfoLinksConfigRequest.status < 300 &&
      sceneFileInfoLinksConfigRequest.responseText
    ) {
      const sceneFileInfoLinksConfigPayload = JSON.parse(
        sceneFileInfoLinksConfigRequest.responseText
      );
      const sceneFileInfoLinksSettings =
        sceneFileInfoLinksConfigPayload?.data?.configuration?.plugins?.sceneFileInfoLinks;
      if (
        sceneFileInfoLinksSettings &&
        typeof sceneFileInfoLinksSettings === "object"
      ) {
        Object.assign(sceneFileInfoLinksConfig, sceneFileInfoLinksSettings);
      }
    }
  } catch (sceneFileInfoLinksError) {
    console.error(
      "sceneFileInfoLinks: failed to read plugin settings",
      sceneFileInfoLinksError
    );
  }

  const sceneFileInfoLinksMappings = [];
  try {
    const sceneFileInfoLinksMappingsRequest = new XMLHttpRequest();
    sceneFileInfoLinksMappingsRequest.open(
      "GET",
      "/plugin/sceneFileInfoLinks/assets/config.py",
      false
    );
    sceneFileInfoLinksMappingsRequest.send(null);
    if (
      sceneFileInfoLinksMappingsRequest.status >= 200 &&
      sceneFileInfoLinksMappingsRequest.status < 300 &&
      sceneFileInfoLinksMappingsRequest.responseText
    ) {
      const sceneFileInfoLinksConfigPy =
        sceneFileInfoLinksMappingsRequest.responseText;
      const sceneFileInfoLinksTupleRegex =
        /\(\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']\s*\)/g;
      let sceneFileInfoLinksTupleMatch =
        sceneFileInfoLinksTupleRegex.exec(sceneFileInfoLinksConfigPy);
      while (sceneFileInfoLinksTupleMatch) {
        let sceneFileInfoLinksOrig = sceneFileInfoLinksTupleMatch[1];
        let sceneFileInfoLinksLocal = sceneFileInfoLinksTupleMatch[2];

        try {
          sceneFileInfoLinksOrig = decodeURIComponent(sceneFileInfoLinksOrig);
        } catch (_) {}
        try {
          sceneFileInfoLinksLocal = decodeURIComponent(sceneFileInfoLinksLocal);
        } catch (_) {}

        sceneFileInfoLinksOrig = sceneFileInfoLinksOrig
          .replace(/^file:\/+/i, "/")
          .replace(/\\/g, "/");
        sceneFileInfoLinksLocal = sceneFileInfoLinksLocal
          .replace(/^file:\/+/i, "/")
          .replace(/\\/g, "/");
        if (!sceneFileInfoLinksOrig.startsWith("/")) {
          sceneFileInfoLinksOrig = `/${sceneFileInfoLinksOrig}`;
        }
        sceneFileInfoLinksMappings.push({
          orig: sceneFileInfoLinksOrig,
          local: sceneFileInfoLinksLocal,
        });

        sceneFileInfoLinksTupleMatch =
          sceneFileInfoLinksTupleRegex.exec(sceneFileInfoLinksConfigPy);
      }
    }
  } catch (sceneFileInfoLinksError) {
    console.error(
      "sceneFileInfoLinks: failed to read static config.py mappings",
      sceneFileInfoLinksError
    );
  }

  sceneFileInfoLinksMappings.sort(
    (sceneFileInfoLinksA, sceneFileInfoLinksB) =>
      sceneFileInfoLinksB.orig.length - sceneFileInfoLinksA.orig.length
  );

  window.PluginApi.patch.after("SceneFileInfoPanel", (...sceneFileInfoLinksArgs) => {
    const { success, error } = window.PluginApi.hooks.useToast();
    const sceneFileInfoLinksCopyPath = (path, label) => {
      if (!navigator?.clipboard?.writeText) {
        error("Clipboard unavailable");
        return;
      }
      navigator.clipboard
        .writeText(path)
        .then(() => success(`Copied ${label} to clipboard`))
        .catch((copyError) => error(copyError));
    };
    const sceneFileInfoLinksRendered =
      sceneFileInfoLinksArgs[sceneFileInfoLinksArgs.length - 1];
    if (sceneFileInfoLinksConfig.showFileLinks === false) {
      return sceneFileInfoLinksRendered;
    }
    const sceneFileInfoLinksProps = sceneFileInfoLinksArgs[0] ?? {};
    const sceneFileInfoLinksScene = sceneFileInfoLinksProps?.scene ?? {};
    const sceneFileInfoLinksAllFiles =
      sceneFileInfoLinksScene?.files ?? sceneFileInfoLinksProps?.files;

    if (
      !Array.isArray(sceneFileInfoLinksAllFiles) ||
      !sceneFileInfoLinksAllFiles.length
    ) {
      return sceneFileInfoLinksRendered;
    }

    const sceneFileInfoLinksFiles = sceneFileInfoLinksAllFiles;

    const sceneFileInfoLinksBlocks = [];

    for (
      let sceneFileInfoLinksFileIndex = 0;
      sceneFileInfoLinksFileIndex < sceneFileInfoLinksFiles.length;
      sceneFileInfoLinksFileIndex += 1
    ) {
      const sceneFileInfoLinksFileEntry =
        sceneFileInfoLinksFiles[sceneFileInfoLinksFileIndex];
      const sceneFileInfoLinksFile =
        sceneFileInfoLinksFileEntry &&
        typeof sceneFileInfoLinksFileEntry === "object"
          ? sceneFileInfoLinksFileEntry
          : { path: sceneFileInfoLinksFileEntry };
      const sceneFileInfoLinksRawPath =
        typeof sceneFileInfoLinksFile.path === "string"
          ? sceneFileInfoLinksFile.path
          : "";

      if (!sceneFileInfoLinksRawPath) {
        continue;
      }

      let sceneFileInfoLinksOriginalPath = sceneFileInfoLinksRawPath;
      try {
        sceneFileInfoLinksOriginalPath = decodeURIComponent(
          sceneFileInfoLinksOriginalPath
        );
      } catch (_) {}
      sceneFileInfoLinksOriginalPath = sceneFileInfoLinksOriginalPath
        .replace(/^file:\/+/i, "/")
        .replace(/\\/g, "/");
      if (!sceneFileInfoLinksOriginalPath.startsWith("/")) {
        sceneFileInfoLinksOriginalPath = `/${sceneFileInfoLinksOriginalPath}`;
      }

      let sceneFileInfoLinksMappedPath = "";
      for (
        let sceneFileInfoLinksMapIndex = 0;
        sceneFileInfoLinksMapIndex < sceneFileInfoLinksMappings.length;
        sceneFileInfoLinksMapIndex += 1
      ) {
        const sceneFileInfoLinksMapping =
          sceneFileInfoLinksMappings[sceneFileInfoLinksMapIndex];
        if (
          !sceneFileInfoLinksOriginalPath
            .toLowerCase()
            .startsWith(sceneFileInfoLinksMapping.orig.toLowerCase())
        ) {
          continue;
        }

        sceneFileInfoLinksMappedPath = `${sceneFileInfoLinksMapping.local}${sceneFileInfoLinksOriginalPath.slice(
          sceneFileInfoLinksMapping.orig.length
        )}`.replace(/\\/g, "/");
        break;
      }

      let sceneFileInfoLinksFileName =
        typeof sceneFileInfoLinksFile.basename === "string"
          ? sceneFileInfoLinksFile.basename
          : "";
      if (!sceneFileInfoLinksFileName) {
        const sceneFileInfoLinksLastSlash =
          sceneFileInfoLinksOriginalPath.lastIndexOf("/");
        sceneFileInfoLinksFileName =
          sceneFileInfoLinksLastSlash >= 0
            ? sceneFileInfoLinksOriginalPath.slice(sceneFileInfoLinksLastSlash + 1)
            : sceneFileInfoLinksOriginalPath;
      }
      try {
        sceneFileInfoLinksFileName = decodeURIComponent(
          sceneFileInfoLinksFileName
        );
      } catch (_) {}

      let sceneFileInfoLinksDownloadHref = "";
      try {
        const sceneFileInfoLinksStreamPath =
          typeof sceneFileInfoLinksScene?.paths?.stream === "string" &&
          sceneFileInfoLinksScene.paths.stream
            ? sceneFileInfoLinksScene.paths.stream
            : "";
        if (sceneFileInfoLinksStreamPath) {
          const sceneFileInfoLinksDownloadURL = new URL(
            sceneFileInfoLinksStreamPath,
            window.location.origin
          );
          if (sceneFileInfoLinksFile?.id != null) {
            sceneFileInfoLinksDownloadURL.searchParams.set(
              "file_id",
              String(sceneFileInfoLinksFile.id)
            );
          }
          sceneFileInfoLinksDownloadURL.searchParams.set("download", "1");
          sceneFileInfoLinksDownloadHref =
            sceneFileInfoLinksDownloadURL.toString();
        }
      } catch (_) {}

      sceneFileInfoLinksBlocks.push(
        window.PluginApi.React.createElement(
          "div",
          {
            key: `scene-file-link-${sceneFileInfoLinksFileIndex}-${sceneFileInfoLinksRawPath}`,
            className: "scene-file-card card",
            style: { marginBottom: "0.75rem" },
          },
          window.PluginApi.React.createElement(
            "div",
            { className: "card-header" },
            window.PluginApi.React.createElement(
              "div",
              { className: "TruncatedText" },
              `File Links ${sceneFileInfoLinksFileIndex} ${sceneFileInfoLinksFileName}`
            )
          ),
          window.PluginApi.React.createElement(
            "div",
            { className: "card-body" },
            sceneFileInfoLinksDownloadHref
              ? window.PluginApi.React.createElement(
                  "a",
                  {
                    href: sceneFileInfoLinksDownloadHref,
                    download: sceneFileInfoLinksFileName || undefined,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    title: `Download ${sceneFileInfoLinksFileName}`,
                    style: {
                      display: "block",
                      marginBottom: "0.35rem",
                      overflowWrap: "anywhere",
                    },
                  },
                  window.PluginApi.React.createElement(
                    window.PluginApi.components.Icon,
                    {
                      icon: window.PluginApi.libraries.FontAwesomeSolid.faDownload,
                      style: { marginRight: "0.35rem" },
                    }
                  ),
                  `Download`
                )
              : null,
            sceneFileInfoLinksMappedPath
              ? window.PluginApi.React.createElement(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      sceneFileInfoLinksCopyPath(
                        sceneFileInfoLinksMappedPath,
                        "Mapped File Path"
                      );
                    },
                    title: sceneFileInfoLinksMappedPath,
                    style: {
                      display: "block",
                      background: "none",
                      border: "none",
                      padding: 0,
                      margin: "0 0 0.25rem 0",
                      color: "var(--link-color, #5ca8ff)",
                      textDecoration: "underline",
                      cursor: "pointer",
                      textAlign: "left",
                      overflowWrap: "anywhere",
                    },
                  },
                  window.PluginApi.React.createElement(
                    window.PluginApi.components.Icon,
                    {
                      icon: window.PluginApi.libraries.FontAwesomeSolid.faCopy,
                      style: { marginRight: "0.35rem" },
                    }
                  ),
                  `Copy Mapped Path`
                )
              : null,
            window.PluginApi.React.createElement(
              "button",
              {
                type: "button",
                onClick: () => {
                  sceneFileInfoLinksCopyPath(
                    sceneFileInfoLinksOriginalPath,
                    "Server Path"
                  );
                },
                title: sceneFileInfoLinksOriginalPath,
                style: {
                  display: "block",
                  background: "none",
                  border: "none",
                  padding: 0,
                  margin: 0,
                  color: "var(--link-color, #5ca8ff)",
                  textDecoration: "underline",
                  cursor: "pointer",
                  textAlign: "left",
                  overflowWrap: "anywhere",
                },
              },
              window.PluginApi.React.createElement(
                window.PluginApi.components.Icon,
                {
                  icon: window.PluginApi.libraries.FontAwesomeSolid.faCopy,
                  style: { marginRight: "0.35rem" },
                }
              ),
              `Copy Server Path`
            )
          ),
        )
      );
    }

    if (!sceneFileInfoLinksBlocks.length) {
      return sceneFileInfoLinksRendered;
    }

    return window.PluginApi.React.createElement(
      window.PluginApi.React.Fragment,
      null,
      sceneFileInfoLinksRendered,
      window.PluginApi.React.createElement(
        "div",
        {
          className: "scene-fileinfo-links",
          style: { marginTop: "0.75rem" },
        },
        ...sceneFileInfoLinksBlocks
      )
    );
  });
})();
