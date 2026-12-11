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

const HISTORY_KEY = "pixelshrink_history_v1";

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
        showError("Please choose valid image files (JPG, PNG, BMP, WEBP).");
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

// Pure Browser Canvas Compression Engine
function compressImageInBrowser(file, targetW, targetH, quality, format) {
    return new Promise((resolve, reject) => {
        const objUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(objUrl);
            const ow = img.width;
            const oh = img.height;

            let nw = ow;
            let nh = oh;
            if (targetW > 0 && targetH > 0) {
                nw = targetW;
                nh = targetH;
            } else if (targetW > 0) {
                nw = targetW;
                nh = Math.max(1, Math.round((oh * targetW) / ow));
            } else if (targetH > 0) {
                nh = targetH;
                nw = Math.max(1, Math.round((ow * targetH) / oh));
            }

            const canvas = document.createElement("canvas");
            canvas.width = nw;
            canvas.height = nh;
            const ctx = canvas.getContext("2d");
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";

            if (format === "jpg") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, nw, nh);
            }
            ctx.drawImage(img, 0, 0, nw, nh);

            const mime = format === "png" ? "image/png" : "image/jpeg";
            canvas.toBlob((blob) => {
                if (!blob) {
                    reject(new Error("Could not compress " + file.name));
                    return;
                }
                const savedPct = file.size > 0
                    ? Math.round(((file.size - blob.size) / file.size) * 1000) / 10
                    : 0;
                const baseName = file.name.replace(/\.[^/.]+$/, "");
                resolve({
                    blob,
                    filename: `compressed_${baseName}.${format}`,
                    record: {
                        originalFilename: file.name,
                        originalSizeBytes: file.size,
                        compressedSizeBytes: blob.size,
                        savedPercentage: savedPct,
                        width: nw,
                        height: nh,
                        outputFormat: format.toUpperCase()
                    }
                });
            }, mime, quality);
        };
        img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            reject(new Error("Invalid image: " + file.name));
        };
        img.src = objUrl;
    });
}

function saveToHistory(newRecords) {
    const existing = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    const updated = [...newRecords.reverse(), ...existing].slice(0, 10);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    renderHistory();
}

function renderHistory() {
    const records = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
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
}

// Compress Button Handler
compressBtn.addEventListener("click", async () => {
    if (selectedFiles.length === 0) return;
    clearError();

    compressBtn.disabled = true;
    btnText.textContent = selectedFiles.length === 1 ? "Compressing..." : "Creating ZIP...";
    btnSpinner.classList.remove("hidden");

    try {
        const targetW = Number(widthInput.value) || 0;
        const targetH = Number(heightInput.value) || 0;
        const quality = Number(qualitySlider.value) / 100;

        if (selectedFiles.length === 1) {
            const res = await compressImageInBrowser(selectedFiles[0], targetW, targetH, quality, selectedFormat);
            if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
            currentBlobUrl = URL.createObjectURL(res.blob);

            afterImg.src = currentBlobUrl;
            afterTag.textContent = "Compressed";
            compressedStats.textContent = `${res.record.width} × ${res.record.height} • ${formatBytes(res.blob.size)}`;

            const pct = res.record.savedPercentage;
            savingsBadge.textContent = pct >= 0 ? `${pct}% Saved` : `+${Math.abs(pct)}% Larger`;
            savingsBadge.classList.remove("hidden");

            downloadBtn.textContent = "Download Compressed Image";
            downloadBtn.download = res.filename;
            downloadBtn.href = currentBlobUrl;
            downloadBtn.classList.remove("hidden");

            saveToHistory([res.record]);
            showToast(`Saved ${pct}% file size!`);
        } else {
            if (typeof JSZip === "undefined") {
                throw new Error("ZIP library failed to load. Please check internet connection.");
            }
            const zip = new JSZip();
            const usedNames = new Set();
            const records = [];
            let totalOrig = 0;
            let totalComp = 0;

            for (const file of selectedFiles) {
                const res = await compressImageInBrowser(file, targetW, targetH, quality, selectedFormat);
                let name = res.filename;
                let counter = 1;
                while (usedNames.has(name)) {
                    const dot = res.filename.lastIndexOf(".");
                    name = `${res.filename.slice(0, dot)}_${counter}${res.filename.slice(dot)}`;
                    counter++;
                }
                usedNames.add(name);
                zip.file(name, res.blob);

                totalOrig += file.size;
                totalComp += res.blob.size;
                records.push(res.record);
            }

            const zipBlob = await zip.generateAsync({ type: "blob" });
            if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
            currentBlobUrl = URL.createObjectURL(zipBlob);

            batchOrigStats.textContent = formatBytes(totalOrig);
            batchCompStats.textContent = formatBytes(totalComp);
            batchSummary.classList.remove("hidden");

            const pct = totalOrig > 0 ? Math.round(((totalOrig - totalComp) / totalOrig) * 1000) / 10 : 0;
            savingsBadge.textContent = pct >= 0 ? `${pct}% Saved` : `+${Math.abs(pct)}% Larger`;
            savingsBadge.classList.remove("hidden");

            downloadBtn.textContent = "Download All as .ZIP";
            downloadBtn.download = "pixelshrink_compressed.zip";
            downloadBtn.href = currentBlobUrl;
            downloadBtn.classList.remove("hidden");

            saveToHistory(records);
            showToast(`Compressed ${selectedFiles.length} images into ZIP!`);
        }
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

clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    showToast("History cleared");
});

renderHistory();