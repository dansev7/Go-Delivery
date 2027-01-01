import { PRIVACY, QUESTIONS, TERMS } from '../../../../packages/mobile/legal';
import { useTitle } from '../parts/Layout';

const PAGES = { help: ['Questions', QUESTIONS], terms: ['Terms and conditions', TERMS], privacy: ['Privacy policy', PRIVACY] } as const;
export default function InfoPage({ page }: { page: keyof typeof PAGES }) {
  const [title, sections] = PAGES[page];
  useTitle(title);
  return <div className="narrow page"><h1 style={{ marginBottom: 26 }}>{title}</h1><div className="stack" style={{ gap: 26 }}>{sections.map(([head, text]) => <section key={head}><h2 style={{ marginBottom: 6 }}>{head}</h2><p style={{ whiteSpace: 'pre-line' }}>{text}</p></section>)}</div></div>;
}
