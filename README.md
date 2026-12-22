# WA Remover

WA Remover is a web app that removes, replaces, or blurs a photo background in 8K Quality for free. Drag in an image, browse for a file, or try one of the bundled samples. You can preview and download the edited PNG without signing in.

## What the app does

| Feature                | Behavior                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Image input            | Accepts one image at a time. The upload screen lists JPEG, PNG, and WebP. The server accepts an image MIME type up to 5 MiB, and the Python worker must be able to decode the file. |
| Background removal     | Runs the pretrained U²-Net segmentation model through `rembg` on the server.                                                                                                     |
| Background replacement | Places the foreground over a solid color or a second image. The replacement image is cropped to cover the original dimensions.                                                      |
| Background blur        | Keeps the detected subject sharp and applies an adjustable Gaussian blur to the background.                                                                                         |
| Preview and download   | Shows the selected image before processing, then displays the result and offers a PNG download.                                                                                     |
| Accounts               | Supports email and username registration, password-based login by username, and session restoration through the profile API.                                                        |
| Other pages            | Includes a before-and-after comparison, direct links to each editor mode, a help center, and an account area with profile and logout controls.                                      |

## How it works

1. The React upload page previews the input and sends it to Express as `multipart/form-data` with the field name `image` and the selected effect.
2. Multer checks the upload type and size, then writes the original to `server/src/uploads/`.
3. Express launches [`remove_bg.py`](server/src/remove_bg.py). Pillow opens the image, and `rembg` uses ONNX Runtime to estimate a foreground mask. For blur or replacement, Pillow composites the cutout over the selected background.
4. The worker saves the PNG in the uploads directory. Express returns its bytes as `image/png`, and the browser uses the response to preview and download the result.

The client uses React 19, Vite 6, React Router, Axios, and Tailwind CSS 4. The API uses Express 5. MongoDB and Mongoose store account records, bcrypt hashes passwords, and the API issues JWTs that expire after three days. Image processing uses files on disk and can run without a database connection.

## Run locally

On Windows, double-click [Open WA Remover.cmd](Open%20WA%20Remover.cmd) after the first-time setup below. It starts the API and Vite in the background, opens your browser once both respond, and reuses the local servers if they are already running. Startup logs are in `.wa-remover/`.

### Prerequisites

- Node.js 22 or 24 with npm.
- Python 3.12 for the image-processing worker. The commands below use a CPU installation.
- A local MongoDB instance or a MongoDB Atlas connection string for signup, login, and profile lookup.
- Internet access to install dependencies and download the model weights on the first image-processing run.

### 1. Install the JavaScript dependencies

Run these commands from the repository root.

```sh
npm --prefix server ci
npm --prefix client ci --include=optional
```

### 2. Create a Python environment

Create a fresh `.venv` at the repository root. The checked-in `venv/` was created on Linux with absolute paths from another machine.

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
. .\.venv\Scripts\Activate.ps1
python -m pip install -r server/requirements.txt
```

**macOS or Linux**

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r server/requirements.txt
```

The example uses the `rembg` version recorded in the repository's original environment. Express automatically uses the root `.venv` when it exists. Set `PYTHON_EXECUTABLE` to use a different interpreter. Without either, Express looks for `python` on Windows or `python3` on macOS and Linux.

### 3. Configure the app

Set the following values in `server/.env`. The example URI assumes a local MongoDB instance. The server selects the `bgremover` database.

```dotenv
PORT=8000
MONGOURL=mongodb://127.0.0.1:27017
```

Set the API base URL in `client/.env`.

```dotenv
VITE_LINK=http://localhost:8000
```

Run the server from `server/` so dotenv reads the intended file. Keep `VITE_LINK` pointed at the Express origin with no trailing slash. Restart Vite after changing it. Use your own local database credentials for development and keep them out of commits.

### 4. Start the server and client

From the repository root, start the API.

```sh
cd server
npm start
```

In a second terminal, start the client from the repository root.

```sh
cd client
npm run dev
```

Open [the local upload page](http://localhost:5173/upload), or use the URL printed by Vite if it chooses another port. Choose **Remove**, **Replace**, or **Blur**, then select an image and apply the effect. Use **Download PNG** to save the result. The first request may take longer while `rembg` downloads the model, typically to `~/.u2net/`. Express uses `.venv/model-cache` if that directory exists. Set `U2NET_HOME` to choose another cache directory.

## API reference

The local API base URL is `http://localhost:8000` with the configuration above. Account endpoints accept or return JSON. The removal endpoint returns the PNG directly.

| Method and path             | Request                                                                                                                                                                                                                                                                         | Success response                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `POST /image/remove`      | Multipart file in `image`. Optional `effect` of `remove` (default), `replace`, or `blur`. Send `color` as a six-digit hex value or a multipart `background` image for replacement. Blur accepts an optional integer `radius` from 1 to 50. No account required. | `200 OK` with an `image/png` body.                        |
| `POST /auth/signup`       | JSON with `username`, `email`, and `password`. Usernames and emails must be unique.                                                                                                                                                                                       | `201 Created` with a confirmation message.                  |
| `POST /auth/login`        | JSON with `username` and `password`.                                                                                                                                                                                                                                        | `200 OK` with a message, JWT in `token`, and user record. |
| `GET /auth/user`          | `Authorization: Bearer <token>` header.                                                                                                                                                                                                                                       | `200 OK` with a message and user record.                    |
| `GET /uploads/<filename>` | Name of a file in the upload directory.                                                                                                                                                                                                                                         | `200 OK` with the stored file, if present.                  |

To call the image API directly, run this from the repository root. In Windows PowerShell, use `curl.exe`.

```sh
curl --fail --show-error -F "image=@client/src/assets/Images/test1.png" -o no-bg.png http://localhost:8000/image/remove
```

To exercise accounts in the browser, register at `/auth/signup`, sign in at `/auth/login`, then reload the page. The client stores the JWT under `bgjwt` in local storage and uses `GET /auth/user` to restore the session.

## Project layout

| Path                                                                              | Responsibility                                                                   |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`client/src/pages/`](client/src/pages/)                                         | Public pages, signup and login views, and dashboard routes.                      |
| [`client/src/pages/Frontend/UploadPage/`](client/src/pages/Frontend/UploadPage/) | File selection, sample images, request handling, preview, and download.          |
| [`client/src/components/`](client/src/components/)                               | Shared navigation, landing sections, image demonstrations, and loaders.          |
| [`client/src/contexts/`](client/src/contexts/)                                   | Authentication and loading state.                                                |
| [`server/src/index.js`](server/src/index.js)                                     | Express entry point, MongoDB connection, route registration, and static uploads. |
| [`server/src/routes/`](server/src/routes/)                                       | Image and account endpoints.                                                     |
| [`server/src/middleware/`](server/src/middleware/)                               | Upload handling and JWT verification.                                            |
| [`server/src/models/auth.js`](server/src/models/auth.js)                         | Mongoose account schema.                                                         |
| [`server/src/remove_bg.py`](server/src/remove_bg.py)                             | Python worker for background removal.                                            |
| [`server/requirements.txt`](server/requirements.txt)                             | Python dependencies for CPU image processing.                                    |
| [`server/src/uploads/`](server/src/uploads/)                                     | Storage for original images and generated PNGs.                                  |

## Development and troubleshooting

- **Build and lint.** From `client/`, run `npm run build` for a production build in `dist/`, `npm run preview` to serve it locally, and `npm run lint` for static checks. The server's `npm test` script is a placeholder.
- **Rollup reports a missing native package.** From the repository root, run `npm --prefix client ci --include=optional` to reinstall the dependencies for your operating system. Rollup, esbuild, and Tailwind use platform-specific optional packages.
- **Isolate the image worker.** From the repository root with the Python environment active, run `python server/src/remove_bg.py client/src/assets/Images/test1.png no-bg.png`. The worker also accepts an HTTP(S) image URL as its first argument. The browser workflow and image API accept file uploads.
- **Upload fails.** Try a bundled sample or a JPEG, PNG, or WebP file under 5 MiB. The UI displays a generic error, so check the Express terminal for Python diagnostics and confirm the model cache is writable.
- **Python executable or module is missing.** Activate the root `.venv`, then run `python -m pip check` to check the installed dependencies. If needed, reinstall them with `python -m pip install -r server/requirements.txt` and restart Express.
- **The browser cannot reach the API.** Check that Express is running and that `VITE_LINK` matches its host and port. For a static client build, set `VITE_LINK` before building and configure the host to serve `index.html` for React Router paths such as `/upload`.
- **Account requests fail.** Check whether MongoDB is reachable and whether `MONGOURL` is correct. Express can start listening before the database connects.

## Data handling

Uploaded originals and generated PNGs remain in `server/src/uploads/` until manually removed. Express serves that directory publicly at `/uploads`, so use non-sensitive images when testing. The current server also logs its database URI and uses a hard-coded JWT signing key. Remove connection-string logging, configure a private signing key, restrict upload access, and define retention before using the app with real accounts or images.
