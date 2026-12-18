// Tailwind v4 reads its theme from app/globals.css; this file is loaded via @config
// and only pins the content globs.
const config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
};
export default config;
