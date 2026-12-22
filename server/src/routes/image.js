const express = require("express");
const path = require("path");
const { existsSync } = require("fs");
const { rm } = require("fs/promises");
const { execFile } = require("child_process");
const { promisify } = require("util");
const upload = require("../middleware/multer");

const router = express.Router();
const run = promisify(execFile);
const uploadImages = upload.fields([{ name: "image", maxCount: 1 }, { name: "background", maxCount: 1 }]);
const script = path.join(__dirname, "..", "remove_bg.py");
const environmentPath = path.resolve(__dirname, "../../../.venv");
const localPython = process.platform === "win32"
    ? path.join(environmentPath, "Scripts", "python.exe")
    : path.join(environmentPath, "bin", "python3");
const modelCache = path.join(environmentPath, "model-cache");

router.post("/remove", (req, res, next) => {
    uploadImages(req, res, error => {
        if (error) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            return res.status(tooLarge ? 413 : 400).json({
                message: tooLarge ? "Each image must be 5 MB or smaller." : "Upload valid image files.",
            });
        }
        next();
    });
}, async (req, res) => {
    const image = req.files?.image?.[0];
    const background = req.files?.background?.[0];
    let output;
    let processed = false;

    try {
        if (!image) return res.status(400).json({ message: "No image received" });

        const { effect = "remove", color, radius = "18" } = req.body ?? {};
        const options = ["--effect", effect];

        switch (effect) {
            case "remove":
                break;
            case "blur":
                if (typeof radius !== "string" || !/^\d+$/.test(radius) || Number(radius) < 1 || Number(radius) > 50) {
                    return res.status(400).json({ message: "Choose a blur strength from 1 to 50." });
                }
                options.push("--radius", radius);
                break;
            case "replace":
                if (background) {
                    options.push("--background", background.path);
                } else if (typeof color === "string" && /^#[\da-f]{6}$/i.test(color)) {
                    options.push("--color", color);
                } else {
                    return res.status(400).json({ message: "Choose a background color or upload a background image." });
                }
                break;
            default:
                return res.status(400).json({ message: "Choose remove, blur, or replace." });
        }

        const id = path.parse(image.filename).name.slice("image-".length);
        output = path.join(path.dirname(image.path), `no-bg-${id}.png`);
        const python = process.env.PYTHON_EXECUTABLE || (existsSync(localPython)
            ? localPython
            : process.platform === "win32" ? "python" : "python3");
        const env = { ...process.env };
        if (!env.U2NET_HOME && existsSync(modelCache)) env.U2NET_HOME = modelCache;

        await run(python, [script, image.path, output, ...options], { env });
        processed = true;
        res.type("png").sendFile(output);
    } catch (error) {
        console.error("Image processing failed:", error.stderr || error.message);
        const invalidImage = error.code === 2;
        res.status(invalidImage ? 400 : 500).json({
            message: invalidImage
                ? "This image could not be opened. Try a valid JPG, PNG, or WebP file."
                : "The image server could not finish processing. Check the server terminal for details.",
        });
    } finally {
        const temporaryFiles = processed ? [background?.path] : [image?.path, background?.path, output];
        for (const file of temporaryFiles.filter(Boolean)) {
            await rm(file, { force: true }).catch(error => console.error("Upload cleanup failed:", error.message));
        }
    }
});

module.exports = router;
