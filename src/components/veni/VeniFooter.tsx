import { Code2, ExternalLink, Globe, Instagram } from "lucide-react";

/** The homepage developer footer, styled with the Veni theme tokens. */
export function VeniFooter() {
  return (
    <footer className="veni-footer">
      <p>
        <Code2 size={16} aria-hidden />
        <span>Developed by</span>
        <a
          href="https://ismaelsilva.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ismael Silva <ExternalLink size={13} aria-hidden />
        </a>
        <span className="veni-footer-role">· Full Stack Product Engineer</span>
      </p>
      <p className="veni-footer-links">
        <a
          href="https://ismaelsilva.org"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Website"
        >
          <Globe size={16} aria-hidden />
        </a>
        <a
          href="https://instagram/ismaelthesilva"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
        >
          <Instagram size={16} aria-hidden />
        </a>
      </p>
    </footer>
  );
}
