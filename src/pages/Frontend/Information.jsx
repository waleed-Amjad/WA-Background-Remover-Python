import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";

const questions = [
  ["Which image formats can I upload?", "Use a JPG, PNG, or WebP image up to 5 MB. Each edit downloads as a PNG at the original image dimensions."],
  ["Can I use my own background?", "Choose Replace in the editor. Pick a solid color or upload a second image. The editor crops the replacement photo to fill the canvas."],
  ["Why is my first edit taking longer?", "A new local installation may need to download the background model on its first edit. Subsequent edits use the cached model."],
  ["Do I need an account?", "You can upload, edit, and download images without signing in."],
];

export default function Information({ page }) {
  if (page === "missing") {
    return <section className="site-shell information-page entrance"><h1>Page <em>not found.</em></h1>
      <Link to="/" className="studio-button studio-button--ink">Back to home</Link>
    </section>;
  }

  return (
    <section className="site-shell information-page entrance">
      <p className="eyebrow">{page === "help" ? "Help center" : "About WA Remover"}</p>
      {page === "help" ? (
        <>
          <h1>Good to <em>know.</em></h1>
          <div className="faq-list">
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<Plus size={20} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </>
      ) : (
        <>
          <h1>Room for <em>the subject.</em></h1>
          <p>WA Remover is a browser-based editor for removing, replacing, and blurring photo backgrounds. It uses the U²-Net model to separate the subject from the scene, then lets you download the result as a PNG.</p>
        </>
      )}
      <Link to="/upload" className="studio-button studio-button--accent">Open editor <ArrowUpRight size={17} aria-hidden="true" /></Link>
    </section>
  );
}
