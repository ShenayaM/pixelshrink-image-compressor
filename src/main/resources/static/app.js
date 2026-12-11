const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const selectedMeta = document.getElementById("selectedMeta");
const fileNameLabel = document.getElementById("fileNameLabel");
const fileInfoLabel = document.getElementById("fileInfoLabel");

const formatSelect = document.getElementById("formatSelect");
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

const emptyPreview = document.getElementById("emptyPreview");
const comparisonBox = document.getElementById("comparisonBox");
const originalPreview = document.getElementById("originalPreview");
const compressedPreview = document.getElementById("compressedPreview");
const waitingCompressed = document.getElementById("waitingCompressed");
const originalStats = document.getElementById("originalStats");
const compressedStats = document.getElementById("compressedStats");
const savingsBadge = document.getElementById("savingsBadge");
const downloadBtn = document.getElementById("downloadBtn");

const historyBody = document.getElementById("historyBody");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let selectedFile = null;
let origW = 0;
let origH = 0;
let currentBlobUrl = null;

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove("hidden");
}

function clearError() {
    errorMsg.classList.add("hidden");
    errorMsg.textContent = "";
}

// Drag & Drop Events
dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener("change", () => {
    if (fileInput.files.length > 0) {
        handleFile(fileInput.files[0]);
    }
});

function handleFile(file) {
    clearError();
    if (!file.type.startsWith("image/")) {
        showError("Please choose a valid image file (JPG, PNG, BMP).");
        return;
    }

    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            origW = img.width;
            origH = img.height;

            fileNameLabel.textContent = file.name;
            fileInfoLabel.textContent = `${origW} × ${origH} • ${formatBytes(file.size)}`;
            selectedMeta.classList.remove("hidden");

            originalPreview.src = e.target.result;
            originalStats.textContent = `${origW} × ${origH} • ${formatBytes(file.size)}`;

            emptyPreview.classList.add("hidden");
            comparisonBox.classList.remove("hidden");

            // Reset previous compressed output
            compressedPreview.classList.add("hidden");
            waitingCompressed.classList.remove("hidden");
            compressedStats.textContent = "-";
            savingsBadge.classList.add("hidden");
            downloadBtn.classList.add("hidden");

            compressBtn.disabled = false;
            btnText.textContent = "Compress & Resize Now";
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// Quality slider & format toggle
qualitySlider.addEventListener("input", () => {
    qualityValue.textContent = qualitySlider.value + "%";
});

formatSelect.addEventListener("change", () => {
    qualityGroup.style.opacity = formatSelect.value === "png" ? "0.45" : "1";
    qualitySlider.disabled = formatSelect.value === "png";
});

// Preset chips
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

// Auto aspect ratio calculation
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

// Send to Spring Boot Backend
compressBtn.addEventListener("click", async () => {
    if (!selectedFile) return;
    clearError();

    compressBtn.disabled = true;
    btnText.textContent = "Compressing...";
    btnSpinner.classList.remove("hidden");

    try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("quality", (Number(qualitySlider.value) / 100).toFixed(2));
        formData.append("format", formatSelect.value);

        if (widthInput.value) formData.append("width", widthInput.value);
        if (heightInput.value) formData.append("height", heightInput.value);

        const response = await fetch("/api/images/compress", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || "Compression failed.");
        }

        const origSize = Number(response.headers.get("X-Original-Size") || selectedFile.size);
        const compSize = Number(response.headers.get("X-Compressed-Size") || 0);
        const savedPct = response.headers.get("X-Saved-Percentage") || "0";
        const outW = response.headers.get("X-Output-Width") || "?";
        const outH = response.headers.get("X-Output-Height") || "?";

        const blob = await response.blob();
        if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
        currentBlobUrl = URL.createObjectURL(blob);

        compressedPreview.src = currentBlobUrl;
        compressedPreview.classList.remove("hidden");
        waitingCompressed.classList.add("hidden");

        const displaySize = compSize > 0 ? compSize : blob.size;
        compressedStats.textContent = `${outW} × ${outH} • ${formatBytes(displaySize)}`;

        savingsBadge.textContent = Number(savedPct) >= 0
            ? `${savedPct}% Saved`
            : `+${Math.abs(Number(savedPct))}% Larger`;
        savingsBadge.classList.remove("hidden");

        const baseName = selectedFile.name.replace(/\.[^/.]+$/, "");
        downloadBtn.href = currentBlobUrl;
        downloadBtn.download = `compressed_${baseName}.${formatSelect.value}`;
        downloadBtn.classList.remove("hidden");

        await loadHistory();
    } catch (err) {
        showError(err.message);
    } finally {
        compressBtn.disabled = false;
        btnText.textContent = "Compress & Resize Now";
        btnSpinner.classList.add("hidden");
    }
});

// Fetch Recent History from Backend
async function loadHistory() {
    try {
        const res = await fetch("/api/images/history");
        if (!res.ok) return;
        const records = await res.json();

        historyBody.innerHTML = "";
        if (records.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 6;
            td.className = "empty-table";
            td.textContent = "No compressions yet.";
            tr.appendChild(td);
            historyBody.appendChild(tr);
            return;
        }

        records.forEach((rec) => {
            const tr = document.createElement("tr");

            const tdName = document.createElement("td");
            tdName.textContent = rec.originalFilename;

            const tdFormat = document.createElement("td");
            tdFormat.textContent = rec.outputFormat;

            const tdDims = document.createElement("td");
            tdDims.textContent = `${rec.width} × ${rec.height}`;

            const tdOrig = document.createElement("td");
            tdOrig.textContent = formatBytes(rec.originalSizeBytes);

            const tdComp = document.createElement("td");
            tdComp.textContent = formatBytes(rec.compressedSizeBytes);

            const tdSaved = document.createElement("td");
            tdSaved.className = "saved-text";
            tdSaved.textContent = `${rec.savedPercentage}%`;

            tr.append(tdName, tdFormat, tdDims, tdOrig, tdComp, tdSaved);
            historyBody.appendChild(tr);
        });
    } catch (e) {
        console.error("Failed to load history", e);
    }
}

clearHistoryBtn.addEventListener("click", async () => {
    await fetch("/api/images/history", { method: "DELETE" });
    await loadHistory();
});

loadHistory();