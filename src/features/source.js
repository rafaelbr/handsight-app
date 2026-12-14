// Image sources: dropzone, file picker, URL, drop anywhere and clipboard paste.

import { drawImageToCanvas, showStatus } from "../core/pipeline.js";
import { t } from "../core/i18n.js";

function isImage(file) {
  return !!file && /^image\//.test(file.type || "");
}

function loadFile(file, successMessage) {
  if (!isImage(file)) {
    showStatus(t("status.notImage"), 2200);
    return;
  }

  const reader = new FileReader();

  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      drawImageToCanvas(img);
      // The Image panel closes itself now that the picture is on the canvas.
      document.dispatchEvent(new CustomEvent("handsight:imageloaded"));
      // applyFilter clears #status 50 ms after the draw: speak afterwards.
      if (successMessage) {
        setTimeout(() => showStatus(successMessage, 1600), 140);
      }
    };
    img.onerror = () => showStatus(t("status.imageReadFailed"), 2200);
    img.src = event.target.result;
  };

  reader.onerror = () => showStatus(t("status.fileReadFailed"), 2200);
  reader.readAsDataURL(file);
}

function loadUrl(url) {
  if (!url) {
    showStatus(t("status.invalidUrl"), 2000);
    return;
  }

  let protocol = "";
  try {
    protocol = new URL(url, window.location.href).protocol;
  } catch {
    showStatus(t("status.invalidUrl"), 2000);
    return;
  }

  if (!["http:", "https:", "data:", "blob:"].includes(protocol)) {
    showStatus(t("status.httpUrlOnly"), 2200);
    return;
  }

  const button = document.getElementById("loadURL");
  const originalLabel = button ? button.textContent : "";
  if (button) {
    button.disabled = true;
    button.textContent = t("source.loading");
  }

  const img = new Image();
  if (protocol === "http:" || protocol === "https:") {
    img.crossOrigin = "anonymous";
  }

  img.onload = () => {
    drawImageToCanvas(img);
    document.dispatchEvent(new CustomEvent("handsight:imageloaded"));
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
    }
    setTimeout(() => showStatus(t("status.urlLoaded"), 1600), 140);
  };

  img.onerror = () => {
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
    }
    showStatus(t("status.urlCors"), 3000);
  };

  img.src = url;
}

export function initSource() {
  const dropzone = document.getElementById("dropzone");
  const upload = document.getElementById("upload");
  const urlInput = document.getElementById("imageURL");
  const loadButton = document.getElementById("loadURL");

  dropzone.addEventListener("click", () => upload.click());

  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      upload.click();
    }
  });

  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("dragover");
  });

  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
    const file = event.dataTransfer.files[0];
    if (file) loadFile(file, t("status.fileLoaded"));
  });

  upload.addEventListener("change", () => {
    const file = upload.files[0];
    if (file) loadFile(file, t("status.fileLoaded"));
    upload.value = "";
  });

  const submitUrl = () => loadUrl(urlInput.value.trim());
  loadButton.addEventListener("click", submitUrl);
  urlInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitUrl();
    }
  });

  // ===== Drop anywhere =====

  let depth = 0;

  function hasFiles(event) {
    const transfer = event.dataTransfer;
    if (!transfer) return false;
    if (transfer.types) {
      return Array.prototype.indexOf.call(transfer.types, "Files") !== -1;
    }
    return true;
  }

  function mark(on) {
    dropzone.classList.toggle("dragover", on);
  }

  document.addEventListener("dragenter", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth += 1;
    mark(true);
  });

  document.addEventListener("dragover", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    mark(true);
  });

  document.addEventListener("dragleave", (event) => {
    if (!hasFiles(event)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) mark(false);
  });

  document.addEventListener("drop", (event) => {
    if (event.defaultPrevented) {
      depth = 0;
      mark(false);
      return;
    }

    event.preventDefault();
    depth = 0;
    mark(false);

    const transfer = event.dataTransfer;
    if (!transfer || !transfer.files || !transfer.files.length) return;
    const file =
      Array.prototype.find.call(transfer.files, isImage) || transfer.files[0];
    loadFile(file, t("status.fileLoaded"));
  });

  // ===== Paste an image from the clipboard =====

  document.addEventListener("paste", (event) => {
    const target = event.target;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }

    const files = (event.clipboardData && event.clipboardData.files) || [];
    const file = Array.prototype.find.call(files, isImage);
    if (!file) return;

    event.preventDefault();
    loadFile(file, t("status.filePasted"));
  });
}
