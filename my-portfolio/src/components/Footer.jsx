import site from "../data/site";

export default function Footer() {
  return (
    <footer className="sheet footer">
      <div className="wrap">
        <span>
          &copy; {new Date().getFullYear()} {site.name}
        </span>
        <span>Built with React and Vite</span>
      </div>
    </footer>
  );
}
