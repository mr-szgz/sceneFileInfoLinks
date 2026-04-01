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
    const sceneFileInfoLinksLinkIcon =
      window.PluginApi.libraries.FontAwesomeSolid.faLink ??
      window.PluginApi.libraries.FontAwesomeSolid.faExternalLinkAlt ??
      window.PluginApi.libraries.FontAwesomeSolid.faCopy;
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
    const sceneFileInfoLinksSceneId =
      sceneFileInfoLinksScene?.id ??
      sceneFileInfoLinksProps?.scene_id ??
      sceneFileInfoLinksProps?.id ??
      null;

    if (
      !Array.isArray(sceneFileInfoLinksAllFiles) ||
      !sceneFileInfoLinksAllFiles.length
    ) {
      return sceneFileInfoLinksRendered;
    }

    const sceneFileInfoLinksFiles = sceneFileInfoLinksAllFiles;

    setTimeout(() => {
      const panel = document.querySelector(".file-info-panel .accordion");
      if (!panel) {
        return;
      }
      const cards = panel.querySelectorAll(".scene-file-card");
      cards.forEach((card, index) => {
        const dl = card.querySelector("dl.scene-file-info.details-list");
        if (!dl) {
          return;
        }
        const hasMapped = !!dl.querySelector("[data-sfil-mapped-path]");
        const hasServer = !!dl.querySelector("[data-sfil-server-path]");
        const hasDownload = !!dl.querySelector("[data-sfil-download]");
        const hasFileName = !!dl.querySelector("[data-sfil-file-name]");
        const hasStashPlay = !!dl.querySelector("[data-sfil-stash-play]");
        if (hasMapped && hasServer && hasDownload && hasFileName && hasStashPlay) {
          return;
        }
        const fileEntry = sceneFileInfoLinksFiles?.[index];
        const file =
          fileEntry && typeof fileEntry === "object"
            ? fileEntry
            : { path: fileEntry };
        let rawPath = typeof file?.path === "string" ? file.path : "";
        if (!rawPath) {
          return;
        }
        try {
          rawPath = decodeURIComponent(rawPath);
        } catch (_) {}
        rawPath = rawPath.replace(/^file:\/+/i, "/").replace(/\\/g, "/");
        if (!rawPath.startsWith("/")) {
          rawPath = `/${rawPath}`;
        }
        let mappedPath = "";
        for (
          let sceneFileInfoLinksMapIndex = 0;
          sceneFileInfoLinksMapIndex < sceneFileInfoLinksMappings.length;
          sceneFileInfoLinksMapIndex += 1
        ) {
          const mapping = sceneFileInfoLinksMappings[sceneFileInfoLinksMapIndex];
          if (!rawPath.toLowerCase().startsWith(mapping.orig.toLowerCase())) {
            continue;
          }
          mappedPath = `${mapping.local}${rawPath.slice(
            mapping.orig.length
          )}`.replace(/\\/g, "/");
          break;
        }
        let downloadHref = "";
        try {
          const streamPath =
            typeof sceneFileInfoLinksScene?.paths?.stream === "string" &&
            sceneFileInfoLinksScene.paths.stream
              ? sceneFileInfoLinksScene.paths.stream
              : "";
          if (streamPath) {
            const downloadURL = new URL(streamPath, window.location.origin);
            if (file?.id != null) {
              downloadURL.searchParams.set("file_id", String(file.id));
            }
            downloadURL.searchParams.set("download", "1");
            downloadHref = downloadURL.toString();
          }
        } catch (_) {}

        let fileName =
          typeof file?.basename === "string" ? file.basename : "";
        if (!fileName) {
          const lastSlash = rawPath.lastIndexOf("/");
          fileName = lastSlash >= 0 ? rawPath.slice(lastSlash + 1) : rawPath;
        }
        const stashHref =
          sceneFileInfoLinksSceneId != null
            ? `stash://scene/${sceneFileInfoLinksSceneId}/${index}?Play=True`
            : "";

        const addCopyRow = (label, value, dataAttr) => {
          if (!value) {
            return;
          }
          const dt = document.createElement("dt");
          dt.setAttribute(dataAttr, "1");
          dt.innerHTML = "&nbsp;";
          dt.style.display = "none";
          const dd = document.createElement("dd");
          dd.setAttribute(dataAttr, "1");
          dd.style.maxWidth = "100%";
          dd.style.gridColumn = "1 / span 2";
          dd.style.width = "100%";

          const button = document.createElement("button");
          button.type = "button";
          button.title = value;
          button.setAttribute("aria-label", `Copy ${label}`);
          button.style.background = "none";
          button.style.border = "none";
          button.style.padding = "0";
          button.style.margin = "0";
          button.style.color = "var(--link-color, #5ca8ff)";
          button.style.cursor = "pointer";
          button.style.textDecoration = "underline";
          button.style.display = "inline-flex";
          button.style.alignItems = "center";
          button.style.gap = "0.35rem";

          const iconDef = window.PluginApi.libraries?.FontAwesomeSolid?.faCopy;
          if (iconDef && Array.isArray(iconDef.icon)) {
            const [width, height, , , pathData] = iconDef.icon;
            const svg = document.createElementNS(
              "http://www.w3.org/2000/svg",
              "svg"
            );
            svg.setAttribute("aria-hidden", "true");
            svg.setAttribute("focusable", "false");
            svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
            svg.style.width = "1em";
            svg.style.height = "1em";
            svg.style.verticalAlign = "middle";
            const paths = Array.isArray(pathData) ? pathData : [pathData];
            paths.forEach((d) => {
              const path = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "path"
              );
              path.setAttribute("fill", "currentColor");
              path.setAttribute("d", d);
              svg.appendChild(path);
            });
            button.appendChild(svg);
          }

          const text = document.createElement("span");
          text.textContent = label.replace(/:$/, "");
          button.appendChild(text);

          button.addEventListener("click", () => {
            sceneFileInfoLinksCopyPath(value, label.replace(/:$/, ""));
          });

          dd.appendChild(button);
          dl.appendChild(dt);
          dl.appendChild(dd);
        };

        const addLinkRow = (label, href, dataAttr) => {
          if (!href) {
            return;
          }
          const dt = document.createElement("dt");
          dt.setAttribute(dataAttr, "1");
          dt.innerHTML = "&nbsp;";
          dt.style.display = "none";
          const dd = document.createElement("dd");
          dd.setAttribute(dataAttr, "1");
          dd.style.maxWidth = "100%";
          dd.style.gridColumn = "1 / span 2";
          dd.style.width = "100%";

          const link = document.createElement("a");
          link.href = href;
          link.rel = "noopener noreferrer";
          link.title = href;
          link.setAttribute("aria-label", label);
          link.style.color = "var(--link-color, #5ca8ff)";
          link.style.textDecoration = "underline";
          link.style.display = "inline-flex";
          link.style.alignItems = "center";
          link.style.gap = "0.35rem";

          const iconDef =
            window.PluginApi.libraries?.FontAwesomeSolid?.faLink ??
            window.PluginApi.libraries?.FontAwesomeSolid?.faExternalLinkAlt ??
            window.PluginApi.libraries?.FontAwesomeSolid?.faCopy;
          if (iconDef && Array.isArray(iconDef.icon)) {
            const [width, height, , , pathData] = iconDef.icon;
            const svg = document.createElementNS(
              "http://www.w3.org/2000/svg",
              "svg"
            );
            svg.setAttribute("aria-hidden", "true");
            svg.setAttribute("focusable", "false");
            svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
            svg.style.width = "1em";
            svg.style.height = "1em";
            svg.style.verticalAlign = "middle";
            const paths = Array.isArray(pathData) ? pathData : [pathData];
            paths.forEach((d) => {
              const path = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "path"
              );
              path.setAttribute("fill", "currentColor");
              path.setAttribute("d", d);
              svg.appendChild(path);
            });
            link.appendChild(svg);
          }

          const text = document.createElement("span");
          text.textContent = label.replace(/:$/, "");
          link.appendChild(text);

          dd.appendChild(link);
          dl.appendChild(dt);
          dl.appendChild(dd);
        };

        const addDownloadRow = (label, href, dataAttr) => {
          if (!href) {
            return;
          }
          const dt = document.createElement("dt");
          dt.setAttribute(dataAttr, "1");
          dt.innerHTML = "&nbsp;";
          dt.style.display = "none";
          const dd = document.createElement("dd");
          dd.setAttribute(dataAttr, "1");
          dd.style.maxWidth = "100%";
          dd.style.gridColumn = "1 / span 2";
          dd.style.width = "100%";

          const link = document.createElement("a");
          link.href = href;
          link.rel = "noopener noreferrer";
          link.setAttribute("download", "");
          link.title = href;
          link.setAttribute("aria-label", label);
          link.style.color = "var(--link-color, #5ca8ff)";
          link.style.textDecoration = "underline";
          link.style.display = "inline-flex";
          link.style.alignItems = "center";
          link.style.gap = "0.35rem";

          const iconDef = window.PluginApi.libraries?.FontAwesomeSolid?.faDownload;
          if (iconDef && Array.isArray(iconDef.icon)) {
            const [width, height, , , pathData] = iconDef.icon;
            const svg = document.createElementNS(
              "http://www.w3.org/2000/svg",
              "svg"
            );
            svg.setAttribute("aria-hidden", "true");
            svg.setAttribute("focusable", "false");
            svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
            svg.style.width = "1em";
            svg.style.height = "1em";
            svg.style.verticalAlign = "middle";
            const paths = Array.isArray(pathData) ? pathData : [pathData];
            paths.forEach((d) => {
              const path = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "path"
              );
              path.setAttribute("fill", "currentColor");
              path.setAttribute("d", d);
              svg.appendChild(path);
            });
            link.appendChild(svg);
          }

          const text = document.createElement("span");
          text.textContent = label.replace(/:$/, "");
          link.appendChild(text);

          dd.appendChild(link);
          dl.appendChild(dt);
          dl.appendChild(dd);
        };

        addCopyRow(
          "Copy Mapped File Path:",
          mappedPath,
          "data-sfil-mapped-path"
        );
        addCopyRow("Copy File Name:", fileName, "data-sfil-file-name");
        addCopyRow(
          "Copy Server Path to File:",
          rawPath,
          "data-sfil-server-path"
        );
        addLinkRow(
          "Play with Stash Protocol:",
          stashHref,
          "data-sfil-stash-play"
        );
        addDownloadRow(
          "Download File (Stream):",
          downloadHref,
          "data-sfil-download"
        );
      });
    }, 0);

    return sceneFileInfoLinksRendered;
  });
})();
