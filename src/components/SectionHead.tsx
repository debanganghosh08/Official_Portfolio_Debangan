import { Decrypt } from './Decrypt';

interface SectionHeadProps {
  index: string;
  title: string;
  /** The plain-language name of the section, for readers who skip the styling. */
  kicker: string;
  id: string;
}

export function SectionHead({ index, title, kicker, id }: SectionHeadProps) {
  return (
    <header className="section-head">
      <p className="section-index" aria-hidden="true">
        <span>{index}</span>
        <span className="section-rule" />
        <span>{kicker}</span>
      </p>
      <h2 className="section-title" id={id}>
        <Decrypt text={title} />
      </h2>
    </header>
  );
}
