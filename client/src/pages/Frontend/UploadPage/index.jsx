import { useEffect, useState } from "react";
import axios from "axios";
import { Download, Loader2, Upload, X } from "lucide-react";
import testImg1 from "../../../assets/Images/test1.png";
import testImg2 from "../../../assets/Images/test2.jpg";
import testImg3 from "../../../assets/Images/test3.jpg";
import testImg4 from "../../../assets/Images/test4.jpg";

const modes = {
    remove: { tab: "Remove", label: "Remove Background", filename: "no-bg.png" },
    replace: { tab: "Replace", label: "Replace Background", filename: "custom-background.png" },
    blur: { tab: "Blur", label: "Blur Background", filename: "blurred-background.png" },
};
const maxFileSize = 5 * 1024 * 1024;
const apiUrl = import.meta.env.VITE_LINK || (import.meta.env.DEV ? "http://localhost:8000" : "");

function useImageUrl(file) {
    const [url, setUrl] = useState("");
    useEffect(() => {
        if (!file) {
            setUrl("");
            return;
        }
        const nextUrl = URL.createObjectURL(file);
        setUrl(nextUrl);
        return () => URL.revokeObjectURL(nextUrl);
    }, [file]);
    return url;
}

function fileError(file) {
    if (!file.type.startsWith("image/")) return "Choose an image file.";
    if (file.size > maxFileSize) return "Each image must be 5 MB or smaller.";
    return "";
}

export default function UploadPage({ initialMode = "remove" }) {
    const [mode, setMode] = useState(initialMode);
    const [selectedFile, setSelectedFile] = useState(null);
    const [background, setBackground] = useState(null);
    const [backgroundType, setBackgroundType] = useState("color");
    const [color, setColor] = useState("#e5e7eb");
    const [radius, setRadius] = useState("18");
    const [result, setResult] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const originalUrl = useImageUrl(selectedFile);
    const resultUrl = useImageUrl(result);

    function resetResult() {
        setResult(null);
        setError("");
    }

    function selectImage(file, save) {
        if (!file) return;
        const problem = fileError(file);
        if (problem) {
            setError(problem);
            return;
        }
        save(file);
        resetResult();
    }

    async function selectSample(src) {
        setBusy("Loading sample…");
        try {
            const response = await fetch(src);
            if (!response.ok) throw new Error("Sample unavailable");
            const blob = await response.blob();
            selectImage(new File([blob], src.split("/").pop(), { type: blob.type }), setSelectedFile);
        } catch {
            setError("Could not load the sample image. Try another sample or choose a file.");
        } finally {
            setBusy("");
        }
    }

    async function processImage() {
        resetResult();
        setBusy("Processing image…");

        const form = new FormData();
        form.append("image", selectedFile);
        form.append("effect", mode);
        if (mode === "blur") form.append("radius", radius);
        if (mode === "replace" && backgroundType === "color") form.append("color", color);
        if (mode === "replace" && backgroundType === "image") form.append("background", background);

        try {
            const { data } = await axios.post(`${apiUrl.replace(/\/$/, "")}/image/remove`, form, {
                responseType: "blob",
            });
            if (!data.type.startsWith("image/png")) throw new Error("Unexpected response");
            setResult(data);
        } catch (reason) {
            if (reason.response?.data?.type?.includes("application/json")) {
                const response = await reason.response.data.text()
                    .then(JSON.parse)
                    .catch(() => null);
                setError(response?.message || "The image could not be processed.");
            } else {
                setError(reason.code === "ERR_NETWORK"
                    ? "Could not reach the image server. Make sure Express is running."
                    : "The image could not be processed. Check the server terminal and try again.");
            }
        } finally {
            setBusy("");
        }
    }

    const ready = selectedFile && (mode !== "replace" || backgroundType !== "image" || background);
    const preview = result ? resultUrl : originalUrl;

    return (
        <section id="image-editor" className="site-shell editor-page">
            <header className="editor-heading entrance">
                <p className="eyebrow">Background editor</p>
                <h1>Edit your <em>background.</em></h1>
            </header>
            <fieldset disabled={Boolean(busy)} className="editor-workspace entrance">
                <legend className="sr-only">Image editor</legend>
                <div className="editor-stage">
                    <div className={`editor-canvas checkerboard ${isDragging ? "is-dragging" : ""}`}
                        onDragOver={event => { event.preventDefault(); if (!busy) setIsDragging(true); }}
                        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false); }}
                        onDrop={event => {
                            event.preventDefault();
                            setIsDragging(false);
                            if (!busy) selectImage(event.dataTransfer.files[0], setSelectedFile);
                        }}
                    >
                        <label className="editor-drop">
                            <input
                                type="file"
                                accept="image/*"
                                aria-label="Source image"
                                className="sr-only"
                                onChange={event => {
                                    selectImage(event.target.files[0], setSelectedFile);
                                    event.target.value = "";
                                }}
                            />
                            {preview ? (
                                <img key={preview} src={preview} alt="Preview" className="editor-preview" />
                            ) : (
                                <div className="drop-prompt">
                                    <span className="tool-icon"><Upload size={23} aria-hidden="true" /></span>
                                    <strong>Drop an image here</strong>
                                    <span>or browse files</span>
                                    <small>JPG, PNG, or WebP up to 5 MB</small>
                                </div>
                            )}
                        </label>
                        {selectedFile && (
                            <>
                                <span role="status" className="editor-image-label image-label">
                                    {result ? "Edited PNG" : "Original"}
                                </span>
                                <button type="button" aria-label="Clear image" className="icon-button clear-image"
                                    onClick={() => { setSelectedFile(null); resetResult(); }}>
                                    <X size={18} aria-hidden="true" />
                                </button>
                            </>
                        )}
                    </div>
                    <div className="editor-samples">
                        <span>Try a sample</span>
                        <div>
                            {[testImg1, testImg2, testImg3, testImg4].map((src, index) => (
                                <button type="button" key={src} aria-label={`Use sample ${index + 1}`} onClick={() => selectSample(src)}>
                                    <img src={src} alt="" />
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="editor-controls">
                    <h2>Effect</h2>
                    <div className="mode-switch" aria-label="Background effect" role="group">
                        {Object.entries(modes).map(([value, { tab }]) => (
                            <button key={value} type="button" aria-pressed={mode === value}
                                onClick={() => { setMode(value); resetResult(); }}>
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div key={mode} className="mode-controls">
                        <p>{mode === "remove" && "Isolate the subject and leave the background transparent."}
                            {mode === "blur" && "Soften the area behind your subject."}
                            {mode === "replace" && "Put a color or another image behind your subject."}
                        </p>
                        {mode === "blur" && (
                            <label className="effect-field">
                                <span>Blur strength <small>{radius}</small></span>
                                <input type="range" min="1" max="50" value={radius}
                                    onChange={event => { setRadius(event.target.value); resetResult(); }} />
                            </label>
                        )}
                        {mode === "replace" && (
                            <>
                                <label className="effect-field">
                                    <span>New background</span>
                                    <select value={backgroundType} onChange={event => { setBackgroundType(event.target.value); resetResult(); }}>
                                        <option value="color">Solid color</option>
                                        <option value="image">Image</option>
                                    </select>
                                </label>
                                {backgroundType === "color" ? (
                                    <label className="effect-field color-field">
                                        <span>Background color <small>{color.toUpperCase()}</small></span>
                                        <input type="color" value={color}
                                            onChange={event => { setColor(event.target.value); resetResult(); }} />
                                    </label>
                                ) : (
                                    <label className="effect-field">
                                        <span>Background image</span>
                                        <input type="file" accept="image/*" onChange={event => {
                                            selectImage(event.target.files[0], setBackground);
                                            event.target.value = "";
                                        }} />
                                        {background && <small>{background.name}</small>}
                                    </label>
                                )}
                            </>
                        )}
                    </div>

                    <div className="editor-actions">
                        <button type="button" disabled={!ready || Boolean(busy)} onClick={processImage}
                            className="studio-button studio-button--accent">
                            {busy && <Loader2 className="processing-spinner" size={18} aria-hidden="true" />}
                            {busy || modes[mode].label}
                        </button>
                        {result && resultUrl && (
                            <a href={resultUrl} download={modes[mode].filename} className="studio-button studio-button--ink">
                                <Download size={17} aria-hidden="true" /> Download PNG
                            </a>
                        )}
                    </div>
                    {error && <p role="alert" className="form-error">{error}</p>}
                </div>
            </fieldset>
        </section>
    );
}
