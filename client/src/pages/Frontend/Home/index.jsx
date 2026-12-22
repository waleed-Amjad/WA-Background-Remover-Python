import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Blend, ChevronsLeftRight, ImagePlus,
  ScanLine, Upload, Download, MousePointer2,
} from "lucide-react";
import original from "../../../assets/Images/editorial-original.webp";
import cutout from "../../../assets/Images/editorial-cutout.webp";

const tools = [
  { title: "Remove", text: "Isolate your subject and save it on a transparent background.", to: "/background-removal", Icon: ScanLine },
  { title: "Replace", text: "Set the scene with a solid color or a photo of your own.", to: "/custom-background", Icon: ImagePlus },
  { title: "Blur", text: "Soften the background and keep the detail where it matters.", to: "/blur-background", Icon: Blend },
];

const steps = [
  { title: "Add a photo", text: "Choose a file, drag one into the editor, or try a sample.", Icon: Upload },
  { title: "Edit the background", text: "Remove it, replace it, or adjust the strength of the blur.", Icon: MousePointer2 },
  { title: "Save your PNG", text: "Preview the edit and download it at the original dimensions.", Icon: Download },
];

function Comparison() {
  const [position, setPosition] = useState(53);
  return (
    <figure className="comparison">
      <div className="comparison-stage checkerboard" style={{ "--split": `${position}%` }}>
        <img src={cutout} width="1200" height="1000" alt="The same subject on a transparent background" fetchPriority="high" />
        <img className="comparison-original" src={original} width="1200" height="1000" alt="A person in an orange dress on a beach" fetchPriority="high" />
        <span className="image-label original-label" aria-hidden="true">Original</span>
        <span className="image-label cutout-label" aria-hidden="true">Cutout</span>
        <div className="comparison-divider" aria-hidden="true">
          <span><ChevronsLeftRight size={19} /></span>
        </div>
        <input type="range" min="0" max="100" value={position}
          aria-label="Compare the original photo and the cutout"
          onChange={event => setPosition(Number(event.target.value))} />
      </div>
      <figcaption><ChevronsLeftRight size={16} aria-hidden="true" /> Drag to compare</figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <section className="site-shell hero">
        <div className="hero-copy entrance">
          <p className="eyebrow">Image background editor</p>
          <h1>Make the subject<br className="hero-break" /> <em className="accent-underline">the whole story.</em></h1>
          <p className="hero-description">Remove, replace, or blur the background of any photo. Get a clean cutout or set a new scene, right in your browser.</p>
          <div className="hero-actions">
            <Link className="studio-button studio-button--accent" to="/upload"><Upload size={19} aria-hidden="true" /> Upload an image <ArrowUpRight size={17} aria-hidden="true" /></Link>
            <Link className="text-action" to="/#how-it-works">How it works <ArrowDown size={15} aria-hidden="true" /></Link>
          </div>
          <p className="file-note">JPG, PNG, and WebP up to 5 MB <span aria-hidden="true">·</span> No sign-in needed</p>
        </div>
        <div className="hero-visual entrance"><Comparison /></div>
      </section>

      <section id="tools" className="site-shell tool-section">
        <div className="section-heading reveal">
          <h2>One editor. <em>Three tools.</em></h2>
          <p>Give your image the background it needs.</p>
        </div>
        <div className="tool-grid">
          {tools.map(({ title, text, to, Icon: icon }) => {
            const Icon = icon;
            return (
              <Link className="tool-card reveal" key={to} to={to}>
                <div className="tool-card-top">
                  <span className="tool-icon"><Icon size={23} aria-hidden="true" /></span>
                  <ArrowUpRight className="tool-arrow" size={20} aria-hidden="true" />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="how-it-works" className="workflow">
        <div className="site-shell workflow-inner">
          <div className="workflow-intro reveal">
            <h2>From upload <em>to finished.</em></h2>
            <Link to="/upload" className="studio-button studio-button--paper">Open the editor <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <ol className="step-list">
            {steps.map(({ title, text, Icon: icon }) => {
              const Icon = icon;
              return (
                <li key={title} className="reveal">
                  <Icon size={21} aria-hidden="true" />
                  <div><h3>{title}</h3><p>{text}</p></div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
