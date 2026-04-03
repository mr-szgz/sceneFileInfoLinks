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
    const mappingSources = [
      "/plugin/sceneFileInfoLinks/assets/config.user.py",
      "/plugin/sceneFileInfoLinks/assets/config.py",
    ];
    let mappingSourceText = "";
    for (let sourceIndex = 0; sourceIndex < mappingSources.length; sourceIndex += 1) {
      const source = `${mappingSources[sourceIndex]}?ts=${Date.now()}`;
      sceneFileInfoLinksMappingsRequest.open("GET", source, false);
      sceneFileInfoLinksMappingsRequest.setRequestHeader(
        "Cache-Control",
        "no-cache"
      );
      sceneFileInfoLinksMappingsRequest.setRequestHeader("Pragma", "no-cache");
      sceneFileInfoLinksMappingsRequest.send(null);
      if (
        sceneFileInfoLinksMappingsRequest.status >= 200 &&
        sceneFileInfoLinksMappingsRequest.status < 300 &&
        sceneFileInfoLinksMappingsRequest.responseText
      ) {
        mappingSourceText = sceneFileInfoLinksMappingsRequest.responseText;
        break;
      }
    }
    if (mappingSourceText) {
      const sceneFileInfoLinksConfigPy = mappingSourceText;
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
      "sceneFileInfoLinks: failed to read config mappings",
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
      const cards = panel ? panel.querySelectorAll(".scene-file-card") : null;
      const isCardLayout = cards && cards.length > 0;

      const injectIntoDl = (dl, index) => {
        if (!dl) {
          return;
        }
        dl.querySelectorAll(
          "[data-sfil-mapped-path]," +
            "[data-sfil-server-path]," +
            "[data-sfil-download]," +
            "[data-sfil-file-name]," +
            "[data-sfil-links-heading]," +
            "[data-sfil-stash-heading]," +
            "[data-sfil-stash-play]," +
            "[data-sfil-stash-download]," +
            "[data-sfil-visomaster-heading]," +
            "[data-sfil-visomaster-open]," +
            "[data-sfil-visomaster-add]"
        ).forEach((node) => node.remove());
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
        const resolveMappedPath = (path) => {
          if (!path) {
            return "";
          }
          for (
            let sceneFileInfoLinksMapIndex = 0;
            sceneFileInfoLinksMapIndex < sceneFileInfoLinksMappings.length;
            sceneFileInfoLinksMapIndex += 1
          ) {
            const mapping =
              sceneFileInfoLinksMappings[sceneFileInfoLinksMapIndex];
            if (!path.toLowerCase().startsWith(mapping.orig.toLowerCase())) {
              continue;
            }
            return `${mapping.local}${path.slice(mapping.orig.length)}`.replace(
              /\\/g,
              "/"
            );
          }
          return "";
        };
        const mappedPath = resolveMappedPath(rawPath);
        let firstMappedPath = "";
        if (sceneFileInfoLinksFiles?.[0]) {
          const firstEntry = sceneFileInfoLinksFiles[0];
          const firstFile =
            firstEntry && typeof firstEntry === "object"
              ? firstEntry
              : { path: firstEntry };
          let firstRawPath =
            typeof firstFile?.path === "string" ? firstFile.path : "";
          if (firstRawPath) {
            try {
              firstRawPath = decodeURIComponent(firstRawPath);
            } catch (_) {}
            firstRawPath = firstRawPath
              .replace(/^file:\/+/i, "/")
              .replace(/\\/g, "/");
            if (!firstRawPath.startsWith("/")) {
              firstRawPath = `/${firstRawPath}`;
            }
            firstMappedPath = resolveMappedPath(firstRawPath);
          }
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
        const stashBase =
          sceneFileInfoLinksSceneId != null
            ? `stash://scene/${sceneFileInfoLinksSceneId}${
                index > 0 ? `/${index}` : ""
              }`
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

        const addHeadingRow = (label, dataAttr) => {
          const dt = document.createElement("dt");
          dt.setAttribute(dataAttr, "1");
          dt.innerHTML = "&nbsp;";
          dt.style.display = "none";
          const dd = document.createElement("dd");
          dd.setAttribute(dataAttr, "1");
          dd.style.maxWidth = "100%";
          dd.style.gridColumn = "1 / span 2";
          dd.style.width = "100%";
          const hr = document.createElement("hr");
          hr.style.margin = "0.5rem 0";
          const text = document.createElement("div");
          text.style.fontWeight = "600";
          text.textContent = label;
          dd.appendChild(hr);
          dd.appendChild(text);
          dl.appendChild(dt);
          dl.appendChild(dd);
        };

        const addLinkRow = (label, href, dataAttr, iconDef) => {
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

          const resolvedIconDef =
            iconDef ??
            window.PluginApi.libraries?.FontAwesomeSolid?.faLink ??
            window.PluginApi.libraries?.FontAwesomeSolid?.faExternalLinkAlt ??
            window.PluginApi.libraries?.FontAwesomeSolid?.faCopy;
          if (resolvedIconDef && Array.isArray(resolvedIconDef.icon)) {
            const [width, height, , , pathData] = resolvedIconDef.icon;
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
          text.textContent = label;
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

        addHeadingRow("File Links", "data-sfil-links-heading");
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
        addDownloadRow(
          "Download File (Stream):",
          downloadHref,
          "data-sfil-download"
        );
        if (sceneFileInfoLinksConfig.enableStashProtocol) {
          addHeadingRow(
            "Stash File Protocol (stash://) Links",
            "data-sfil-stash-heading"
          );
          const playHref = stashBase ? `${stashBase}?play=1` : "";
          const stashDownloadHref = stashBase ? `${stashBase}?download=1` : "";
          addLinkRow(
            "Play Video",
            playHref,
            "data-sfil-stash-play",
            window.PluginApi.libraries?.FontAwesomeSolid?.faPlay ??
              window.PluginApi.libraries?.FontAwesomeSolid?.faPlayCircle
          );
          addLinkRow(
            "Download File (Stream)",
            stashDownloadHref,
            "data-sfil-stash-download",
            window.PluginApi.libraries?.FontAwesomeSolid?.faDownload
          );
        }
        if (sceneFileInfoLinksConfig.enableVisoMasterProtocol) {
          addHeadingRow(
            "VisoMaster Protocol (visomaster://) Links",
            "data-sfil-visomaster-heading"
          );
          let visoHref = "";
          if (firstMappedPath) {
            visoHref = `visomaster://target-videos/load/${encodeURIComponent(
              firstMappedPath
            )}`;
          }
          addLinkRow(
            "Open in VisoMaster",
            visoHref,
            "data-sfil-visomaster-open",
            window.PluginApi.libraries?.FontAwesomeSolid?.faUser ??
              window.PluginApi.libraries?.FontAwesomeSolid?.faUserAlt ??
              window.PluginApi.libraries?.FontAwesomeSolid?.faIdBadge
          );
          let visoAddHref = "";
          if (firstMappedPath) {
            visoAddHref = `visomaster://target-videos/add/${encodeURIComponent(
              firstMappedPath
            )}`;
          }
          addLinkRow(
            "Add to VisoMaster",
            visoAddHref,
            "data-sfil-visomaster-add",
            window.PluginApi.libraries?.FontAwesomeSolid?.faUserPlus ??
              window.PluginApi.libraries?.FontAwesomeSolid?.faUser ??
              window.PluginApi.libraries?.FontAwesomeSolid?.faUserAlt ??
              window.PluginApi.libraries?.FontAwesomeSolid?.faIdBadge
          );
        }
      };

      if (isCardLayout) {
        cards.forEach((card, index) => {
          const dl = card.querySelector("dl.scene-file-info.details-list");
          injectIntoDl(dl, index);
        });
        return;
      }

      const singleDl = document.querySelector(
        ".file-info-panel > div > dl.scene-file-info.details-list"
      );
      if (singleDl) {
        injectIntoDl(singleDl, 0);
      }
    }, 0);

    return sceneFileInfoLinksRendered;
  });
})();
