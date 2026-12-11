const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const selectedMeta = document.getElementById("selectedMeta");
const fileNameLabel = document.getElementById("fileNameLabel");
const fileInfoLabel = document.getElementById("fileInfoLabel");

const segBtns = document.querySelectorAll(".seg-btn");
const qualityGroup = document.getElementById("qualityGroup");
const qualitySlider = document.getElementById("qualitySlider");
const qualityValue = document.getElementById("qualityValue");

const widthInput = document.getElementById("widthInput");
const heightInput = document.getElementById("heightInput");
const lockAspect = document.getElementById("lockAspect");
const presetChips = document.querySelectorAll(".chip");

const compressBtn = document.getElementById("compressBtn");
const btnText = document.getElementById("btnText");
const btnSpinner = document.getElementById("btnSpinner");
const errorMsg = document.getElementById("errorMsg");

const previewTitle = document.getElementById("previewTitle");
const emptyPreview = document.getElementById("emptyPreview");
const singlePreviewSection = document.getElementById("singlePreviewSection");
const batchPreviewSection = document.getElementById("batchPreviewSection");
const batchList = document.getElementById("batchList");
const batchSummary = document.getElementById("batchSummary");
const batchOrigStats = document.getElementById("batchOrigStats");
const batchCompStats = document.getElementById("batchCompStats");

const compareSlider = document.getElementById("compareSlider");
const splitRange = document.getElementById("splitRange");
const beforeImg = document.getElementById("beforeImg");
const afterImg = document.getElementById("afterImg");
const afterTag = document.getElementById("afterTag");
const originalStats = document.getElementById("originalStats");
const compressedStats = document.getElementById("compressedStats");
const savingsBadge = document.getElementById("savingsBadge");
const downloadBtn = document.getElementById("downloadBtn");

const historyBody = document.getElementById("historyBody");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const globalSavedText = document.getElementById("globalSavedText");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const toast = document.getElementById("toast");

let selectedFiles = [];
let selectedFormat = "jpg";
let origW = 0;
let origH = 0;
let currentBlobUrl = null;

// Theme setup
const savedTheme = localStorage.getItem("pixelshrink-theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
themeIcon.textContent = savedTheme === "dark" ? "☀️" : "🌙";

themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("pixelshrink-theme", next);
    themeIcon.textContent = next === "dark" ? "☀️" : "🌙";
});

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3000);
}

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove("hidden");
}

function clearError() {
    errorMsg.classList.add("hidden");
    errorMsg.textContent = "";
}

// Split Slider
splitRange.addEventListener("input", () => {
    compareSlider.style.setProperty("--pos", splitRange.value + "%");
});

// Format Switch
segBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        segBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        selectedFormat = btn.dataset.format;
        qualityGroup.style.opacity = selectedFormat === "png" ? "0.45" : "1";
        qualitySlider.disabled = selectedFormat === "png";
    });
});

// Drag & Drop
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("dragover"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
});

fileInput.addEventListener("change", () => {
    if (fileInput.files.length > 0) handleFiles(fileInput.files);
});

function handleFiles(fileList) {
    clearError();
    const valid = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (valid.length === 0) {
        showError("Please choose valid image files (JPG, PNG, BMP).");
        return;
    }
    if (valid.length > 20) {
        showError("Maximum 20 images allowed per batch.");
        return;
    }

    selectedFiles = valid;
    savingsBadge.classList.add("hidden");
    downloadBtn.classList.add("hidden");
    emptyPreview.classList.add("hidden");

    if (selectedFiles.length === 1) {
        setupSingleFile(selectedFiles[0]);
    } else {
        setupBatchFiles(selectedFiles);
    }
}

function setupSingleFile(file) {
    previewTitle.textContent = "Interactive Before / After";
    batchPreviewSection.classList.add("hidden");
    singlePreviewSection.classList.remove("hidden");

    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            origW = img.width;
            origH = img.height;

            fileNameLabel.textContent = file.name;
            fileInfoLabel.textContent = `${origW} × ${origH} • ${formatBytes(file.size)}`;
            selectedMeta.classList.remove("hidden");

            beforeImg.src = e.target.result;
            afterImg.src = e.target.result;
            afterTag.textContent = "Ready to Compress";
            compareSlider.style.setProperty("--pos", "50%");
            splitRange.value = 50;

            originalStats.textContent = `${origW} × ${origH} • ${formatBytes(file.size)}`;
            compressedStats.textContent = "Click Compress";

            compressBtn.disabled = false;
            btnText.textContent = "Compress & Resize Now";
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function setupBatchFiles(files) {
    origW = 0;
    origH = 0;
    previewTitle.textContent = `Batch Queue (${files.length} Images)`;
    singlePreviewSection.classList.add("hidden");
    batchPreviewSection.classList.remove("hidden");
    batchSummary.classList.add("hidden");

    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    fileNameLabel.textContent = `${files.length} images selected`;
    fileInfoLabel.textContent = `Total: ${formatBytes(totalSize)}`;
    selectedMeta.classList.remove("hidden");

    batchList.innerHTML = "";
    files.forEach((f) => {
        const item = document.createElement("div");
        item.className = "batch-item";
        const nameSpan = document.createElement("span");
        nameSpan.textContent = f.name;
        const sizeSpan = document.createElement("span");
        sizeSpan.textContent = formatBytes(f.size);
        item.append(nameSpan, sizeSpan);
        batchList.appendChild(item);
    });

    compressBtn.disabled = false;
    btnText.textContent = `Compress ${files.length} Images to ZIP`;
}

// Quality & Presets
qualitySlider.addEventListener("input", () => {
    qualityValue.textContent = qualitySlider.value + "%";
});

presetChips.forEach((chip) => {
    chip.addEventListener("click", () => {
        presetChips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        const w = chip.dataset.width;
        widthInput.value = w;
        if (w && origW > 0 && lockAspect.checked) {
            heightInput.value = Math.max(1, Math.round((origH * Number(w)) / origW));
        } else if (!w) {
            heightInput.value = "";
        }
    });
});

widthInput.addEventListener("input", () => {
    if (lockAspect.checked && origW > 0 && widthInput.value) {
        heightInput.value = Math.max(1, Math.round((origH * Number(widthInput.value)) / origW));
    }
});

heightInput.addEventListener("input", () => {
    if (lockAspect.checked && origH > 0 && heightInput.value) {
        widthInput.value = Math.max(1, Math.round((origW * Number(heightInput.value)) / origH));
    }
});

// Compress Action (Single or Batch)
compressBtn.addEventListener("click", async () => {
    if (selectedFiles.length === 0) return;
    clearError();

    compressBtn.disabled = true;
    btnText.textContent = selectedFiles.length === 1 ? "Compressing..." : "Creating ZIP...";
    btnSpinner.classList.remove("hidden");

    try {
        const formData = new FormData();
        formData.append("quality", (Number(qualitySlider.value) / 100).toFixed(2));
        formData.append("format", selectedFormat);
        if (widthInput.value) formData.append("width", widthInput.value);
        if (heightInput.value) formData.append("height", heightInput.value);

        const isBatch = selectedFiles.length > 1;
        if (isBatch) {
            selectedFiles.forEach((f) => formData.append("files", f));
        } else {
            formData.append("file", selectedFiles[0]);
        }

        const endpoint = isBatch ? "/api/images/compress-batch" : "/api/images/compress";
        const response = await fetch(endpoint, { method: "POST", body: formData });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || "Compression failed.");
        }

        const origSize = Number(response.headers.get("X-Original-Size") || 0);
        const compSize = Number(response.headers.get("X-Compressed-Size") || 0);
        const savedPct = response.headers.get("X-Saved-Percentage") || "0";

        const blob = await response.blob();
        if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
        currentBlobUrl = URL.createObjectURL(blob);

        if (isBatch) {
            batchOrigStats.textContent = formatBytes(origSize);
            batchCompStats.textContent = formatBytes(compSize > 0 ? compSize : blob.size);
            batchSummary.classList.remove("hidden");
            downloadBtn.textContent = "Download All as .ZIP";
            downloadBtn.download = "pixelshrink_compressed.zip";
            showToast(`Compressed ${selectedFiles.length} images into ZIP!`);
        } else {
            const outW = response.headers.get("X-Output-Width") || "?";
            const outH = response.headers.get("X-Output-Height") || "?";
            afterImg.src = currentBlobUrl;
            afterTag.textContent = "Compressed";
            compressedStats.textContent = `${outW} × ${outH} • ${formatBytes(compSize > 0 ? compSize : blob.size)}`;
            const baseName = selectedFiles[0].name.replace(/\.[^/.]+$/, "");
            downloadBtn.textContent = "Download Compressed Image";
            downloadBtn.download = `compressed_${baseName}.${selectedFormat}`;
            showToast(`Saved ${savedPct}% file size!`);
        }

        savingsBadge.textContent = Number(savedPct) >= 0
            ? `${savedPct}% Saved`
            : `+${Math.abs(Number(savedPct))}% Larger`;
        savingsBadge.classList.remove("hidden");

        downloadBtn.href = currentBlobUrl;
        downloadBtn.classList.remove("hidden");
        await loadHistory();
    } catch (err) {
        showError(err.message);
    } finally {
        compressBtn.disabled = false;
        btnText.textContent = selectedFiles.length > 1
            ? `Compress ${selectedFiles.length} Images to ZIP`
            : "Compress & Resize Now";
        btnSpinner.classList.add("hidden");
    }
});

// History + Global Saved Counter
async function loadHistory() {
    try {
        const res = await fetch("/api/images/history");
        if (!res.ok) return;
        const records = await res.json();

        let totalSavedBytes = 0;
        historyBody.innerHTML = "";

        if (records.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 6;
            td.className = "empty-table";
            td.textContent = "No compressions yet.";
            tr.appendChild(td);
            historyBody.appendChild(tr);
            globalSavedText.textContent = "0 KB saved locally";
            return;
        }

        records.forEach((rec) => {
            totalSavedBytes += Math.max(0, rec.originalSizeBytes - rec.compressedSizeBytes);

            const tr = document.createElement("tr");
            const tdName = document.createElement("td"); tdName.textContent = rec.originalFilename;
            const tdFormat = document.createElement("td"); tdFormat.textContent = rec.outputFormat;
            const tdDims = document.createElement("td"); tdDims.textContent = `${rec.width} × ${rec.height}`;
            const tdOrig = document.createElement("td"); tdOrig.textContent = formatBytes(rec.originalSizeBytes);
            const tdComp = document.createElement("td"); tdComp.textContent = formatBytes(rec.compressedSizeBytes);
            const tdSaved = document.createElement("td");
            tdSaved.className = "saved-text";
            tdSaved.textContent = `${rec.savedPercentage}%`;

            tr.append(tdName, tdFormat, tdDims, tdOrig, tdComp, tdSaved);
            historyBody.appendChild(tr);
        });

        globalSavedText.textContent = `${formatBytes(totalSavedBytes)} saved locally`;
    } catch (e) {
        console.error("Failed to load history", e);
    }
}

clearHistoryBtn.addEventListener("click", async () => {
    await fetch("/api/images/history", { method: "DELETE" });
    await loadHistory();
    showToast("History cleared");
});

loadHistory();